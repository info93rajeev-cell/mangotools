import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { engineLoaders } from '../../generated/engine-loaders.ts';
import * as runtime from '../../packages/runtime/src/index.ts';

function realWorkerHost(): runtime.WorkerHost {
  const handle = runtime.createRequestHandler(engineLoaders, (signal) =>
    runtime.createBrowserContext({ signal }),
  );
  let nextId = 1;
  return {
    async run(operationId, input, params) {
      const response = await handle({ id: nextId++, type: 'run', operationId, input, params });
      if (!response?.ok) {
        return {
          ok: false,
          error: response?.error ?? {
            code: 'INTERNAL_ERROR',
            messageKey: 'errors.INTERNAL_ERROR',
          },
        };
      }
      return { ok: true, value: response.value, warnings: response.warnings };
    },
    dispose() {},
  };
}

beforeEach(() => vi.spyOn(runtime, 'getWorkerHost').mockImplementation(realWorkerHost));
afterEach(() => vi.restoreAllMocks());

import {
  addTerm,
  openFaults,
  paise,
  pay,
  paymentState,
  removeTerm,
  stageComplete,
} from '../../packages/ui/src/toolkit/construction-planner/site/contract.ts';
import { runSiteLedger } from '../../packages/ui/src/toolkit/construction-planner/site/siteEngineAdapter.ts';
import { stageTemplateById } from '../../packages/ui/src/toolkit/construction-planner/site/stageStrings.ts';

const stage: runtime.SiteStage = {
  id: 's',
  templateId: 'design',
  status: 'done',
  checksDone: [],
  progressPercent: 100,
};
const term = {
  id: 'agreement',
  stageIds: ['s', 's2'],
  name: 'Milestone',
  amountPaise: '10001',
  partIds: ['wall'],
};
const base = addTerm(
  { ...runtime.createEmptySite('owner'), stages: [stage, { ...stage, id: 's2' }] },
  term,
);
const entry = { id: 'e1', date: '2026-12-23', amount: '30.01', reason: 'Advance for supplies' };
it('needs all stages, checks and inspector confirmation, keeping early reasons on the only payment', async () => {
  expect(paymentState(base, term).state).toBe('not due');
  expect(pay(base, term.id, { ...entry, reason: '  ' })).toBe(base);
  const partial = pay(base, term.id, entry);
  expect(partial.expenses[0].earlyReason).toBe(entry.reason);
  expect(pay(partial, term.id, entry)).toBe(partial);
  expect(paymentState(partial, term)).toMatchObject({ remaining: 7000n, state: 'part paid' });
  expect(runtime.siteManagementSchema.safeParse(partial).success).toBe(true);
  const paid = pay(partial, term.id, { ...entry, id: 'e2', amount: '70' });
  expect(paymentState(paid, term).state).toBe('paid');
  expect(pay(paid, term.id, { ...entry, id: 'e3' })).toBe(paid);
  expect(await runSiteLedger(paid)).toMatchObject({
    ok: true,
    output: { cashPaid: '100.01', totalCost: '100.01', expense: '100.01', payable: '0.00' },
  });
  expect(await runSiteLedger(paid, { from: '2026-12-24' })).toMatchObject({
    ok: true,
    output: { cashPaid: '0.00' },
  });
});
it('open faults advise only and due payments do not require a reason', () => {
  const checksDone = stageTemplateById('design')?.checks.map((c) => c.id) ?? [];
  const done = { ...base, stages: base.stages.map((s) => ({ ...s, checksDone })) };
  expect(paymentState(done, term).state).toBe('due');
  expect(paymentState({ ...done, stages: [done.stages[0], stage] }, term).state).toBe('not due');
  expect(paise('0.001')).toBeNull();
  expect(paise('999999999999.99')).toBe(99999999999999n);
  const faults = [
    { id: 'f1', partId: 'wall', description: 'crack', status: 'fixed' as const, history: [] },
    { id: 'f2', partId: 'wall', description: 'finish', status: 'closed' as const, history: [] },
  ];
  expect(openFaults(term, { rooms: [], parts: [], faults })).toHaveLength(1);
  expect(pay(done, term.id, { ...entry, reason: '' }).expenses).toHaveLength(1);
  expect(stageComplete({ ...stage, status: 'in-progress', checksDone })).toBe(false);
});

import { assertRevisionsImmutable } from '../../packages/runtime/src/construction-planner/storage.ts';
import { createSampleProject } from '../../packages/ui/src/toolkit/construction-planner/sampleData.ts';
import {
  decide,
  propose,
  signedPrice,
  totals,
} from '../../packages/ui/src/toolkit/construction-planner/site/extraWork.ts';

it('applies signed approvals once, leaves the owner budget alone, books no expense and locks approved records', async () => {
  const plan = {
    builtUpAreaSqFtPerFloor: '1000',
    storeys: 1,
    startDate: '2026-12-01',
    totalBudget: '500.00',
  };
  const item: runtime.ExtraWork = {
    id: 'change',
    status: 'proposed',
    pricePaise: '101',
    extraDays: 2,
    change: 'Tiles',
    why: 'Size',
    date: '2026-12-01',
    askedBy: 'Owner',
  };
  const pending = propose({ ...base, plan }, item);
  const d = { id: item.id, decidedBy: 'Owner', decidedOn: item.date, status: 'approved' as const };
  expect(signedPrice('-0.01')).toBe(-1n);
  expect(signedPrice('+10')).toBe(1000n);
  expect(totals(pending)).toMatchObject({ changes: 0n, total: 10001n, budget: 50000n });
  expect(totals(decide(pending, { ...d, status: 'refused' })).changes).toBe(0n);
  expect(decide(pending, { ...d, decidedBy: '' })).toBe(pending);
  const approved = decide(pending, d);
  expect(decide(approved, { ...d, status: 'refused' })).toBe(approved);
  const follow = propose(approved, { ...item, id: 'correction', pricePaise: '-20' });
  const revised = decide(follow, { ...d, id: 'correction' });
  expect(totals(revised)).toEqual({ agreed: 10001n, changes: 81n, total: 10082n, budget: 50000n });
  expect(await runSiteLedger(revised)).toMatchObject({
    ok: true,
    output: {
      budgetRemaining: '500.00',
      contractorLater: '100.82',
      expense: '0.00',
      cashPaid: '0.00',
    },
  });
  const project = { ...createSampleProject(), site: approved };
  expect(() => assertRevisionsImmutable(project, { ...project, site: pending })).toThrow(
    'APPROVED_CHANGE_LOCKED',
  );
  expect(() => assertRevisionsImmutable(project, { ...project, site: revised })).not.toThrow();
  expect(runtime.siteManagementSchema.safeParse(revised).success).toBe(true);
});
it('removes an agreed stage only while nothing is paid against it', () => {
  const clean = addTerm({ ...base, contractStages: [], expenses: [] }, term);
  expect(removeTerm(clean, term.id).contractStages).toEqual([]);
  const paid = pay(clean, term.id, { ...entry, reason: 'advance' });
  expect(paid.expenses).toHaveLength(1);
  expect(removeTerm(paid, term.id)).toBe(paid);
});
