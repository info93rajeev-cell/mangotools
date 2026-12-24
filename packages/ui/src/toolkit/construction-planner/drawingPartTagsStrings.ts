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
  tooMany: {
    hi: 'प्रोजेक्ट में अधिकतम 5,000 हिस्से रख सकते हैं। कम मंज़िलें या हिस्से चुनें।',
    en: 'The project limit is 5,000 parts. Choose fewer floors or marks.',
  },
  saveFailed: {
    hi: 'हिस्से सहेजे नहीं गए। चयन जाँचकर फिर कोशिश करें।',
    en: 'Could not save parts. Check the selection and try again.',
  },
  failedNotice: {
    hi: 'हिस्से ढूँढने में दिक्कत आई। दोबारा कोशिश करें या हाथ से मार्क करें।',
    en: 'Finding parts did not work. Try again or mark parts by hand.',
  },
  floorLabel: { hi: 'यह ड्रॉइंग किस मंज़िल की है?', en: 'Which floor is this drawing for?' },
  extraFloors: {
    hi: 'इसी शीट की अतिरिक्त मंज़िलें',
    en: 'Additional floors for this sheet',
  },
  floorPlaceholder: { hi: 'मंज़िल चुनें', en: 'Choose the floor' },
  chooseFloorFirst: {
    hi: 'पहले ऊपर से मंज़िल चुनें। साथ में अतिरिक्त मंज़िलें भी चुन सकते हैं। फुटिंग केवल नींव में जुड़ती हैं।',
    en: 'Choose one or more floors first. Footings go into the foundation only once.',
  },
  partsOnSheet: { hi: 'इस ड्रॉइंग के हिस्से', en: 'Parts on this drawing' },
  tapPartHint: {
    hi: 'किसी रंगीन हिस्से को दबाकर काम, तारीख़ और नोट दर्ज करें।',
    en: 'Tap a coloured part to record work, date and note.',
  },
  statusDone: { hi: 'पूरा', en: 'Done' },
  statusRunning: { hi: 'चालू', en: 'Running' },
  statusPending: { hi: 'बाकी', en: 'Pending' },
  foundation: { hi: 'नींव', en: 'Foundation' },
  closePart: { hi: 'बंद करें', en: 'Close' },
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
