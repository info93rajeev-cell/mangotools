import type { BuildPartKind } from '@mangotools/runtime';
import type { BiText, SiteLanguage } from './site/siteStrings.ts';

export function partTagText(t: BiText, lang: SiteLanguage): string {
  return t[lang];
}

export const partTagStrings = {
  findBtn: { hi: 'हिस्से ढूँढें', en: 'Find parts' },
  findingStatus: { hi: 'ड्रॉइंग में हिस्से खोजे जा रहे हैं…', en: 'Finding parts on this drawing…' },
  noTextScanNotice: {
    hi: 'इस ड्रॉइंग में पढ़ने लायक टेक्स्ट नहीं मिला (स्कैन या फ़ोटो)। अभी हिस्से हाथ से मार्क करें।',
    en: 'No readable text found in this drawing (scan or photo). Mark parts by hand for now.',
  },
  noneFoundNotice: {
    hi: 'इस पेज पर कोई नया F/C/B/S/D/W मार्क नहीं मिला।',
    en: 'No F/C/B/S/D/W marks were found on this page.',
  },
  proposalsBarTitle: { hi: 'मिले हिस्से (पुष्टि बाकी):', en: 'Proposed parts (not confirmed):' },
  acceptOneBtn: { hi: 'स्वीकार करें', en: 'Accept' },
  removeOneBtn: { hi: 'हटाएँ', en: 'Remove' },
  acceptAllPrefix: { hi: 'सभी स्वीकारें: ', en: 'Accept all ' },
  clearAllBtn: { hi: 'सब हटाएँ', en: 'Clear all' },
  acceptedStatus: { hi: 'हिस्से प्रोजेक्ट में जोड़े गए।', en: 'Parts added to project.' },
} as const;

export const PART_KIND_SHORT_LABELS: Readonly<Partial<Record<BuildPartKind, BiText>>> = {
  footing: { hi: 'फुटिंग', en: 'Footings' },
  column: { hi: 'कॉलम', en: 'Columns' },
  beam: { hi: 'बीम', en: 'Beams' },
  slab: { hi: 'छत', en: 'Slabs' },
  door: { hi: 'दरवाज़े', en: 'Doors' },
  window: { hi: 'खिड़कियाँ', en: 'Windows' },
};
