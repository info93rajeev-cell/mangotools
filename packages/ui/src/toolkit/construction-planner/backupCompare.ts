import type { ConstructionProject } from '@mangotools/runtime';

/** How many records a person typed or marked, to compare a backup with the open project. */
export function entryCount({ site, buildModel }: ConstructionProject): number {
  const marks = Object.values(site?.attendance ?? {}).reduce(
    (sum, day) => sum + Object.keys(day).length,
    0,
  );
  const lists = [
    site?.workers,
    site?.workerPayments,
    site?.materials,
    site?.expenses,
    site?.contractStages,
    site?.extraWork,
    site?.issues,
    site?.choices,
    ...(site?.stages ?? []).map((stage) => stage.photos),
    buildModel?.faults,
    ...(buildModel?.parts ?? []).map((part) => part.log),
  ];
  const doneStages = (site?.stages ?? []).filter((stage) => stage.status !== 'not-started').length;
  return marks + doneStages + lists.reduce((sum, list) => sum + (list?.length ?? 0), 0);
}
