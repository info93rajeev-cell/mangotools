import type { ConstructionProject, ProjectOverview } from '@mangotools/runtime';
import { reportStrings as t } from './reportStrings.ts';
import { reportStr } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export function printOverview(overview: ProjectOverview, lang: SiteLanguage = 'en'): string[][] {
  return [
    [reportStr('location', lang), overview.location],
    [reportStr('projectType', lang), overview.projectType],
    [reportStr('floors', lang), overview.floors],
    [
      reportStr('standards', lang),
      [overview.concreteStandard, overview.rebarStandard].filter(Boolean).join(', '),
    ],
  ].filter(([, value]) => value.trim());
}
export function printPageRules(lang: SiteLanguage = 'en'): string {
  // Hindi says "पेज 2 / 3", English "Page 2 of 3".
  const of = lang === 'hi' ? ' / ' : ` ${t.of} `;
  return `@page { size: A4 portrait; margin: 12mm 10mm 16mm;
    @bottom-right { content: ${JSON.stringify(`${reportStr('page', lang)} `)} counter(page) ${JSON.stringify(of)} counter(pages); font: 9pt sans-serif; color: #000; }
  }`;
}

export const PROVENANCE_COLUMNS = [t.engineVersion, t.referenceDataVersion] as const;

export function revisionProvenanceValues(revision: ConstructionProject['revisions'][number]) {
  const provenance = revision.provenance;
  return [
    provenance?.engineVersion ?? t.versionNotRecorded,
    provenance?.referenceDataVersion ?? t.versionNotRecorded,
  ] as const;
}

export function printProvenance(
  revision: ConstructionProject['revisions'][number],
  lang: SiteLanguage = 'en',
) {
  const provenance = revision.provenance;
  const missing = reportStr('versionNotRecorded', lang);
  return [
    [reportStr('engineVersion', lang), provenance?.engineVersion ?? missing],
    [reportStr('referenceDataVersion', lang), provenance?.referenceDataVersion ?? missing],
  ] as const;
}
