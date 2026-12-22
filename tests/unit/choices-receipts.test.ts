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

import { readFileSync } from 'node:fs';
import { createEmptyProject } from '../../packages/ui/src/toolkit/construction-planner/projectModel.ts';
import {
  addChoice,
  deadline,
  lateChoices,
  setChosen,
} from '../../packages/ui/src/toolkit/construction-planner/site/choices.ts';
import {
  runSiteLedger,
  runSiteSchedule,
} from '../../packages/ui/src/toolkit/construction-planner/site/siteEngineAdapter.ts';
import { createSiteStages } from '../../packages/ui/src/toolkit/construction-planner/site/stageBuilder.ts';

const plan = { builtUpAreaSqFtPerFloor: '900', storeys: 1, startDate: '2026-12-01' };
const base = { ...runtime.createEmptySite('owner'), plan, stages: createSiteStages(1) };
const typed: runtime.SiteChoice = { id: 'a', kind: 'tiles', decideBy: '2026-12-01', chosen: false };
const stage: runtime.SiteChoice = {
  id: 'b',
  kind: 'paint',
  stageId: 'design',
  daysBefore: 3,
  chosen: false,
};
const site = addChoice(addChoice(base, typed), stage);
it('uses the scheduled baseline across month boundaries and only shows unresolved late choices', async () => {
  const result = await runSiteSchedule(site, '2026-12-21', 'en');
  if (!result.ok) throw Error(result.errorMessage);
  const schedule = result.output;
  expect(deadline(stage, site, schedule)).toBe('2026-11-28');
  expect(deadline(stage, site, null)).toBeUndefined();
  expect(lateChoices(site, schedule, '2026-12-01').map((x) => x.c.id)).toEqual(['b']);
  expect(lateChoices(site, schedule, '2026-12-02')).toHaveLength(2);
  expect(
    lateChoices(setChosen(site, 'b', true), schedule, '2026-12-02').map((x) => x.c.id),
  ).toEqual(['a']);
  expect(lateChoices(site, null, '2026-12-02')).toHaveLength(1);
});
it('uses ISO weeks including the previous calendar year, rejects week 53 when absent and dates before production', () => {
  expect(runtime.cementAge(1, 2025, '2025-01-01')).toEqual({ youngest: 0, oldest: 2 });
  expect(runtime.cementAge(53, 2020, '2021-01-10')).toEqual({ youngest: 7, oldest: 13 });
  expect(runtime.cementAge(53, 2025, '2026-01-10')).toBeNull();
  expect(runtime.cementAge(1, 2026, '2025-12-28')).toBeNull();
});
const photo = readFileSync('tests/artifacts/screenshots/cp5-home-1366-dark-en.jpg').toString(
  'base64',
);
const entry: runtime.MaterialMovement = {
  id: 'r1',
  date: '2026-12-10',
  material: 'cement',
  unit: 'bag',
  quantity: '2',
  kind: 'received',
  brand: 'Brand',
  grade: 'Grade',
  manufactureWeek: 48,
  manufactureYear: 2026,
  photos: [photo, photo, photo],
  amount: '500',
  paidAmount: '300',
};
it('isolates receipt metadata from the ledger, restores optional photos with no model and accepts older projects', async () => {
  const project = {
    ...createEmptyProject('receipts', '2026-12-10'),
    site: { ...site, materials: [entry] },
  };
  expect(await runSiteLedger(project.site)).toMatchObject({
    ok: true,
    output: { cashPaid: '300.00', material: '500.00' },
  });
  for (const includeDrawings of [false, true]) {
    const json = runtime.exportProject(project, { includeDrawings });
    const restored = runtime.importProject(json);
    if (restored.status !== 'success') throw Error(restored.status);
    const receipt = restored.project.site?.materials[0];
    expect(receipt?.photos?.length ?? 0).toBe(includeDrawings ? 3 : 0);
    expect(receipt?.brand).toBe('Brand');
    expect(restored.project.site?.choices).toHaveLength(2);
  }
  expect(runtime.importProject(runtime.exportProject({ ...project, site: base })).status).toBe(
    'success',
  );
  for (const invalid of [
    { kind: 'used' },
    { photos: [photo, photo, photo, photo] },
    { material: 'steel' },
    { manufactureYear: undefined },
    { photos: ['invalid'] },
  ]) {
    expect(
      runtime.siteManagementSchema.safeParse({ ...site, materials: [{ ...entry, ...invalid }] })
        .success,
    ).toBe(false);
  }
});
