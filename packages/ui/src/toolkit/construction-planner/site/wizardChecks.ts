import { amountInWords, spokenAmount } from './amountWords.ts';
import type { AreaUnit } from './areaConverter.ts';
import { toSqFtString } from './areaConverter.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { wizardStrings as wz } from './wizardStrings.ts';

/** Outside these the number is probably a slip. They are a suggestion, not a rule: we only ask. */
const AREA = { low: 200, high: 20_000 };
const BUDGET = { low: 100_000, high: 500_000_000 };

/** A question about a number that looks too small or too large, or an empty text. */
export function oddNumberQuestion(
  step: number,
  state: { areaInput: string; areaUnit: AreaUnit; budget: string },
  lang: SiteLanguage,
): string {
  if (step === 2) {
    const area = Number(toSqFtString(state.areaInput, state.areaUnit) ?? AREA.low);
    if (area < AREA.low) return wz.areaSmallFmt(String(area), lang);
    return area > AREA.high ? wz.areaLargeFmt(String(area), lang) : '';
  }
  if (step === 5 && state.budget.trim()) {
    const budget = spokenAmount(state.budget);
    const words = amountInWords(budget, lang);
    if (Number(budget) < BUDGET.low) return wz.budgetSmallFmt(words, lang);
    return Number(budget) > BUDGET.high ? wz.budgetLargeFmt(words, lang) : '';
  }
  return '';
}
