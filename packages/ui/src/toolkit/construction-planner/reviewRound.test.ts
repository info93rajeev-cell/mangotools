import {
  type BuildModel,
  type BuildPart,
  createEmptySite,
  type SavedBar,
  siteManagementSchema,
} from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { notForCutting } from './barReview.ts';
import { accept, floorBase, type Review } from './dxf/data.ts';
import { plannedDay } from './model/modelActions.ts';
import { slipFor, type WorkSlipData, type WorkSlipItem } from './model/workSlip.ts';
import { multipliedArea, toSqFtString } from './site/areaConverter.ts';
import { addIssue, closeIssue, openIssues } from './site/siteIssues.ts';
import { stagePartProgress } from './site/stageParts.ts';
import { todaySteps } from './site/TodaySteps.tsx';

const box = (z: string, dz: string) => ({ x: '0', y: '0', z, dx: '1000', dy: '230', dz });
const part = (id: string, kind: BuildPart['kind'], level: number, steps = 0): BuildPart => ({
  id,
  mark: id,
  kind,
  level,
  roomIds: [],
  boxes: [box(String(level * 3173), kind === 'slab' ? '125' : '3048')],
  confirmed: true,
  log: Array.from({ length: steps }, (_, step) => ({
    id: `${id}-${step}`,
    step,
    date: '2026-01-01',
    by: '',
    note: '',
  })),
});

describe('faults found by the review team', () => {
  it('never offers a straight beam bar without anchorage as ready to cut', () => {
    const bar = (
      memberType: SavedBar['memberType'],
      dimensionsMm: Record<string, string>,
      shape = 'straight',
    ) => ({ memberType, shapeDetails: { shapeType: shape, dimensionsMm } }) as unknown as SavedBar;
    expect(notForCutting(bar('beam', { span: '3225' }))).toBe(true);
    expect(notForCutting(bar('beam', { span: '3225', leg: '400' }))).toBe(false);
    expect(notForCutting(bar('beam', { hook: '80' }, 'closed-tie'))).toBe(false);
    expect(notForCutting(bar('slab', { span: '3225' }))).toBe(false);
    const lapped = { ...bar('column', { span: '3100' }), lap: { count: 1, lengthMm: '800' } };
    expect(notForCutting(lapped as unknown as SavedBar)).toBe(false);
  });

  it('puts a DXF floor on top of the floor below and refuses one inside it', () => {
    const slab = { ...part('S', 'slab', 0), boxes: [box('3048', '125')] };
    const model: BuildModel = { rooms: [], parts: [part('W', 'wall', 0), slab] };
    expect(floorBase(model, 1)).toBe('3173');
    expect(floorBase(model, 0)).toBeNull();
    const upper = (z: string) =>
      ({
        rooms: [],
        parts: [{ ...part('W1', 'wall', 1), boxes: [box(z, '3048')] }],
      }) as unknown as Review;
    expect(() => accept(model, upper('0'), 'sheet')).toThrow('OVERLAP');
    expect(accept(model, upper('3173'), 'sheet').parts).toHaveLength(3);
  });

  it('keeps the columns-free choice when another floor is saved', () => {
    const model: BuildModel = { rooms: [], parts: [], wallsCarrySlab: true };
    const review = { rooms: [], parts: [part('W', 'wall', 0)] } as unknown as Review;
    expect(accept(model, review, 'sheet').wallsCarrySlab).toBe(true);
  });

  it('turns a plan for tomorrow into today, then missed', () => {
    expect(plannedDay('2026-12-24', '2026-12-23')).toBe('tomorrow');
    expect(plannedDay('2026-12-24', '2026-12-24')).toBe('today');
    expect(plannedDay('2026-12-24', '2026-12-28')).toBe('missed');
  });

  it('gives a worker only his own kind of work', () => {
    const item = (stepKey: string) => ({ id: stepKey, stepKey }) as WorkSlipItem;
    const slip = {
      tomorrow: [item('paint'), item('masonry')],
      running: [item('paint')],
      notStarted: [],
      done: [item('')],
      openFaults: [],
    } as unknown as WorkSlipData;
    const own = slipFor(slip, { trade: 'all', stepKey: 'masonry', worker: ' सलीम ' });
    expect(own.worker).toBe('सलीम');
    expect(own.tomorrow.map((i) => i.stepKey)).toEqual(['masonry']);
    expect(own.running).toEqual([]);
  });

  it('shows when the stages and the 3D record disagree', () => {
    const parts = [part('W1', 'wall', 0, 1), part('W2', 'wall', 0), part('W3', 'wall', 1)];
    const progress = stagePartProgress(
      { buildModel: { rooms: [], parts } },
      { templateId: 'brickwork', floor: 0 },
    );
    expect(progress).toMatchObject({ total: 2, pending: [{ id: 'W2' }] });
    expect(stagePartProgress(null, { templateId: 'brickwork', floor: 0 })).toBeNull();
  });

  it('keeps a fault without any 3D part, closed only with a name', () => {
    const issue = { id: 'i', date: '2026-01-01', description: ' Crack ' };
    const site = addIssue(createEmptySite('owner'), issue);
    expect(openIssues(site)[0]?.description).toBe('Crack');
    expect(closeIssue(site, 'i', ' ', '2026-01-02')).toBe(site);
    const closed = closeIssue(site, 'i', 'Verma', '2026-01-02');
    expect(openIssues(closed)).toEqual([]);
    expect(siteManagementSchema.safeParse(closed).success).toBe(true);
  });

  it('works out 30x40', () => {
    expect(multipliedArea('30 x 40')).toBe('1200');
    expect(toSqFtString('30×40', 'sqft')).toBe('1200');
    expect(toSqFtString('x40', 'sqft')).toBeNull();
  });

  it('asks to start the work first, and not for workers during paperwork', () => {
    const stage = {
      id: 'design',
      templateId: 'design',
      status: 'not-started' as const,
      progressPercent: 0,
      checksDone: [],
    };
    const steps = todaySteps({
      site: createEmptySite('owner'),
      stage,
      today: '2026-01-01',
      moneyNote: '',
      lang: 'en',
    });
    expect(steps.map((s) => [s.id, s.state]).slice(0, 2)).toEqual([
      ['start', 'next'],
      ['attendance', 'optional'],
    ]);
  });
});
