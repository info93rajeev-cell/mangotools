import { existsSync, readFileSync } from 'node:fs';
import type { BuildModel, BuildPart, SiteStage } from '@mangotools/runtime';
import { createEmptySite, siteManagementSchema } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { stageComplete } from './contract.ts';
import { finishStop } from './finishStop.ts';
import { syncStagesForStoreys } from './ownerProject.ts';
import { testRecordText } from './StageTestRecord.tsx';
import { unfinishedPredecessors, validateFinishStage } from './stageActions.ts';
import { createSiteStages } from './stageBuilder.ts';
import { isTicked, stageChecks, toggleTick } from './stageChecks.ts';
import { STAGE_DEPENDENCIES } from './stageDependencies.ts';
import { pipePhotoCount, stagePartProgress } from './stageParts.ts';
import { stageTemplateById } from './stageStrings.ts';

const find = (stages: SiteStage[], id: string) => {
  const stage = stages.find((s) => s.id === id);
  if (!stage) throw Error(id);
  return stage;
};
const part = (
  kind: BuildPart['kind'],
  steps: number,
  extra: Partial<BuildPart> = {},
): BuildPart => ({
  id: kind,
  mark: kind,
  kind,
  level: 0,
  roomIds: ['bath'],
  boxes: [],
  confirmed: true,
  log: Array.from({ length: steps }, (_, step) => ({
    id: `${kind}${step}`,
    step,
    date: '2027-01-01',
  })),
  ...extra,
});
const house = (...parts: BuildPart[]): { buildModel: BuildModel } => ({
  buildModel: { rooms: [{ id: 'bath', name: 'Bath', level: 0 }], parts },
});

describe('stages of the electrician and the plumber', () => {
  it('keeps the stage order equal to the template file', () => {
    const file = 'docs/construction-planner/site-stage-template.yaml';
    if (!existsSync(file)) return;
    const data = parse(readFileSync(file, 'utf8')) as { stages: { id: string; after: unknown }[] };
    for (const { id, after } of data.stages)
      expect(STAGE_DEPENDENCIES[id]?.filter((rule) => rule.at !== 'above')).toEqual(after);
  });

  it('gives the wiring stage to new plans only, also when an old plan grows', () => {
    const old = createSiteStages(1, false);
    const grown = syncStagesForStoreys({ ...createEmptySite('owner'), stages: old }, 2);
    expect(grown.some((s) => s.templateId === 'wiring')).toBe(false);
    expect(createSiteStages(2).filter((s) => s.templateId === 'wiring')).toHaveLength(2);
    const names = (stages: SiteStage[]) =>
      unfinishedPredecessors(find(stages, 'roof-waterproofing'), stages, 1, 'en').join();
    expect(names(old)).not.toContain('masonry');
    expect(names(createSiteStages(1))).toContain('masonry');
  });

  it('counts one old tick for both trades and lets each be taken off alone', () => {
    expect(isTicked(['conduits'], 'slab-electric')).toBe(true);
    expect(isTicked(['conduits'], 'slab-plumbing')).toBe(true);
    const left = toggleTick(['props', 'conduits'], 'slab-electric');
    expect(isTicked(left, 'slab-electric')).toBe(false);
    expect(isTicked(left, 'slab-plumbing')).toBe(true);
    expect(toggleTick(left, 'slab-electric')).toContain('slab-electric');
  });

  it('keeps a stage finished that ended before the new checks came', () => {
    const template = stageTemplateById('backfill');
    const open = find(createSiteStages(1), 'backfill');
    const old = {
      ...open,
      status: 'done' as const,
      checksDone: ['layers', 'backfill-termite', 'dpc'],
    };
    expect(stageComplete(old)).toBe(true);
    expect(stageComplete({ ...old, checksDone: ['layers'] })).toBe(false);
    expect(stageChecks(old, template)).toHaveLength(3);
    expect(stageChecks(open, template)).toHaveLength(5);
    expect(validateFinishStage({ ...old, status: 'in-progress' }, 'en')).toContain('Tick all');
  });

  it('does not let fittings end before the pipes, plaster and wiring', () => {
    const stages = createSiteStages(1);
    const fittings = find(stages, 'fittings@0');
    const site = { stages, model: undefined, lang: 'en' as const };
    const stop = finishStop(fittings, site);
    expect(stop?.skipped).toEqual(['services@0', 'inside-plaster@0', 'wiring@0']);
    const answer = { date: '2027-01-01', by: 'A. Verma', reason: 'Seen on site' };
    const signed = { ...fittings, overrides: [{ ...answer, skipped: stop?.skipped ?? [] }] };
    expect(finishStop(signed, site)).toBeNull();
    const done = stages.map((s) => ({ ...s, status: 'done' as const }));
    expect(finishStop(fittings, { ...site, stages: done })).toBeNull();
    const old = createSiteStages(1, false);
    expect(finishStop(fittings, { ...site, stages: old })?.skipped).toHaveLength(2);
  });

  it('stops the fittings stage and the handover while a failed test is open', () => {
    const wire = part('light-circuit', 2);
    const fault = {
      id: 'f1',
      partId: wire.id,
      description: '0.2 MΩ',
      status: 'fixed' as const,
      history: [],
    };
    const model = { ...house(wire).buildModel, rooms: house(wire).buildModel?.rooms ?? [] };
    const failed = { ...model, parts: [wire], faults: [fault] };
    const stages = createSiteStages(1).map((s) => ({ ...s, status: 'done' as const }));
    for (const id of ['fittings@0', 'final-handover']) {
      const stage = stages.find((s) => s.id === id);
      if (!stage) throw new Error(id);
      const site = { stages, model: failed, lang: 'en' as const };
      expect(finishStop(stage, site)?.skipped).toEqual([wire.id]);
      const closed = { ...failed, faults: [{ ...fault, status: 'closed' as const }] };
      expect(finishStop(stage, { ...site, model: closed })).toBeNull();
    }
  });

  it('names pipes without a leak test before the wall closes', () => {
    const stages = createSiteStages(1);
    const services = find(stages, 'services@0');
    const stop = (...parts: BuildPart[]) =>
      finishStop(services, { stages, model: house(...parts).buildModel, lang: 'en' });
    expect(stop(part('cold-water', 1), part('soil', 0), part('light-circuit', 0))).toMatchObject({
      skipped: ['cold-water', 'soil'],
      names: ['Bath: Cold water pipe (cold-water)', 'Bath: Soil pipe (soil)'],
    });
    expect(stop(part('cold-water', 2), part('soil', 3))).toBeNull();
    expect(stop(part('sewer-line', 0, { roomIds: ['place:outside'] }))).toBeNull();
  });

  it('never lets anyone sign for wiring that leaks current', () => {
    const stages = createSiteStages(1).map((s) => ({ ...s, status: 'done' as const }));
    const wiring = find(stages, 'wiring@0');
    const site = { stages, model: undefined, lang: 'en' as const };
    const low = { ...wiring, testRecord: { tester: 'Salim', insulation: '0.4' } };
    expect(finishStop(low, site)).toMatchObject({ skipped: [] });
    expect(finishStop({ ...low, testRecord: { insulation: '1' } }, site)).toBeNull();
    const saved = siteManagementSchema.parse({ ...createEmptySite('owner'), stages: [low] });
    expect(saved.stages[0]?.testRecord).toEqual(low.testRecord);
    expect(testRecordText(low, 'en')).toBe('Tester’s name: Salim · Lowest insulation (MΩ): 0.4');
  });

  it('counts the board, the earthing and wet floors, and keeps outside work apart', () => {
    const project = house(
      part('light-circuit', 3),
      part('distribution-board', 0),
      part('earthing', 1, { level: 0, roomIds: ['place:outside'] }),
      part('floor', 0),
      part('floor', 0, { id: 'dry', roomIds: ['hall'] }),
      part('soil', 1),
      part('sewer-line', 0, { roomIds: ['place:outside'] }),
    );
    const pending = (templateId: string, floor?: number) =>
      stagePartProgress(project, { templateId, ...(floor === undefined ? {} : { floor }) })
        ?.pending.map((p) => p.id)
        .sort();
    expect(pending('services', 0)).toEqual(['distribution-board', 'soil']);
    expect(pending('wiring', 0)).toEqual(['distribution-board']);
    expect(pending('fittings', 0)).toEqual(['distribution-board', 'earthing', 'soil']);
    expect(pending('fittings', 1)).toEqual(['earthing']);
    expect(pending('wet-waterproofing', 0)).toEqual(['floor']);
    expect(pending('outside-works')).toEqual(['sewer-line']);
    expect(pending('final-handover')).toContain('sewer-line');
    expect(pipePhotoCount(project, { templateId: 'services', floor: 0 })).toBe(0);
    expect(pipePhotoCount(project, { templateId: 'fittings', floor: 0 })).toBeNull();
  });
});
