import type { BuildModel, BuildPart, SiteStage } from '@mangotools/runtime';
import { partTitle } from '../model/partLabels.ts';
import { MIN_INSULATION, nextTest } from '../model/partTests.ts';
import { isPlace } from '../model/roomPlaces.ts';
import type { SiteLanguage } from './siteStrings.ts';
import type { SiteRole } from './stageCatalogEngineer.ts';
import { type SiteStageRecord, stageFullName } from './stageDependencies.ts';
import type { StageStop } from './stageStop.ts';
import { tradeStageStrings as tt } from './tradeStageStrings.ts';

interface Site {
  stages: readonly SiteStage[];
  model: BuildModel | undefined;
  lang: SiteLanguage;
  role?: SiteRole | undefined;
}

/** Work a fittings test depends on. It may start early, but it cannot be written down as passed. */
const BEFORE_FITTINGS = ['services', 'inside-plaster', 'wiring'];

/** Stands in for the first step, to see what a pipe that is not laid yet will need next. */
const LAID = { id: 'laid', step: 0, date: '2000-01-01' };

/** Pipes of this floor that are about to be hidden although no leak test is recorded. */
export function untestedPipes(stage: SiteStage, model: BuildModel | undefined): BuildPart[] {
  if (stage.templateId !== 'services') return [];
  return (model?.parts ?? []).filter((part) => {
    if (!part.confirmed || part.level !== (stage.floor ?? 0)) return false;
    if (part.roomIds.some(isPlace)) return false;
    // A pipe that is not laid yet is not tested either.
    const next =
      part.log.length === 0 ? nextTest({ ...part, log: part.log.concat(LAID) }) : nextTest(part);
    return next === 'supply' || next === 'drain';
  });
}

function answered(stage: SiteStageRecord, skipped: readonly string[]): boolean {
  return Boolean(stage.overrides?.some((item) => skipped.every((id) => item.skipped.includes(id))));
}

function openWork(stage: SiteStageRecord, { stages, lang, role }: Site): StageStop | null {
  if (stage.templateId !== 'fittings') return null;
  const open = stages.filter(
    (s) => BEFORE_FITTINGS.includes(s.templateId) && s.floor === stage.floor && s.status !== 'done',
  );
  if (!open.length) return null;
  return {
    text: tt.fittingsEarly[lang],
    skipped: open.map((s) => s.id),
    names: open.map((s) => stageFullName(s, lang, role)),
    needsCube: false,
    first: open,
  };
}

function openLeakTests(stage: SiteStageRecord, { model, lang }: Site): StageStop | null {
  const pipes = untestedPipes(stage, model).slice(0, 200);
  if (!pipes.length) return null;
  return {
    text: tt.leakTestMissing[lang],
    skipped: pipes.map((part) => part.id),
    names: pipes.map((part) => partTitle(part, model?.rooms ?? [], lang)),
    needsCube: false,
    first: [],
  };
}

/** What keeps a stage from being finished although every box is ticked. */
export function finishStop(stage: SiteStageRecord, site: Site): StageStop | null {
  const reading = stage.testRecord?.insulation;
  if (reading !== undefined && Number(reading) < MIN_INSULATION)
    // Nobody can sign for wiring that leaks current. It is repaired and tested again.
    return {
      text: tt.insulationLow[site.lang],
      skipped: [],
      names: [],
      needsCube: false,
      first: [],
    };
  const stop = openWork(stage, site) ?? openLeakTests(stage, site);
  return stop && answered(stage, stop.skipped) ? null : stop;
}
