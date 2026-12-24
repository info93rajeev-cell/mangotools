import { MATERIAL_PRESET_LABELS, MATERIAL_UNIT_LABELS } from './siteMaterialsMoneyStrings.ts';
import type { BiText, SiteLanguage } from './siteStrings.ts';

function shown(labels: Record<string, BiText>, raw: string, lang: SiteLanguage): string {
  return labels[raw.trim().toLowerCase()]?.[lang] ?? raw;
}

/** The stored word is English for known items, so the same item is never counted twice. */
function stored(labels: Record<string, BiText>, text: string): string {
  const typed = text.trim().toLowerCase();
  const match = Object.entries(labels).find(
    ([, label]) => label.hi === typed || label.en.toLowerCase() === typed,
  );
  return match ? match[0] : text;
}

export const materialName = (raw: string, lang: SiteLanguage) =>
  shown(MATERIAL_PRESET_LABELS, raw, lang);
export const unitName = (raw: string, lang: SiteLanguage) => shown(MATERIAL_UNIT_LABELS, raw, lang);
export const storedMaterial = (text: string) => stored(MATERIAL_PRESET_LABELS, text);
export const storedUnit = (text: string) => stored(MATERIAL_UNIT_LABELS, text);
