import type { SiteStage } from '@mangotools/runtime';
import type { SiteLanguage } from './siteStrings.ts';
import { STAGE_TEMPLATES } from './stageStrings.ts';

/** Pass false to add floors to a plan made before the wiring stage, which keeps its old order. */
export function createSiteStages(storeys: number, tradePlan = true): SiteStage[] {
  if (!Number.isInteger(storeys) || storeys < 1 || storeys > 60) {
    throw new Error('Storeys must be an integer between 1 and 60.');
  }
  const stages: SiteStage[] = [];
  for (const template of STAGE_TEMPLATES) {
    if (template.tradePlan && !tradePlan) continue;
    if (template.each === 'once') {
      stages.push({
        id: template.id,
        templateId: template.id,
        status: 'not-started',
        progressPercent: 0,
        checksDone: [],
      });
      continue;
    }
    for (let floor = 0; floor < storeys; floor++) {
      stages.push({
        id: `${template.id}@${floor}`,
        templateId: template.id,
        floor,
        status: 'not-started',
        progressPercent: 0,
        checksDone: [],
      });
    }
  }
  return stages;
}

export function storeyCode(storeys: number): string {
  return storeys <= 1 ? 'G' : `G+${storeys - 1}`;
}

export function storeyLabel(storeys: number, lang: SiteLanguage): string {
  const code = storeyCode(storeys);
  if (storeys <= 1) return lang === 'hi' ? 'G (सिर्फ़ भूतल)' : 'G (Ground only)';
  return lang === 'hi' ? `${code} (${storeys} मंज़िल)` : `${code} (${storeys} storeys)`;
}
