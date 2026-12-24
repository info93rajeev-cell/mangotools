import type { SiteLanguage } from './siteStrings.ts';

const text = {
  title: ['Choices to make', 'फ़ैसले लेने हैं'],
  kind: ['Choose an item', 'सामान चुनें'],
  tiles: ['Tiles', 'टाइलें'],
  taps: ['Taps', 'नल'],
  paint: ['Paint', 'पेंट'],
  doors: ['Doors', 'दरवाज़े'],
  switches: ['Switches and switch boards', 'स्विच और बोर्ड की जगह'],
  fans: ['Fans and lights', 'पंखे और लाइट की जगह'],
  ac: ['AC and geyser places', 'AC और गीज़र की जगह'],
  detail: ['Room or detail (optional)', 'कमरा या विवरण (वैकल्पिक)'],
  date: ['Decide by', 'फ़ैसले की तारीख'],
  stage: ['Linked stage', 'जुड़ा चरण'],
  manual: ['Enter a date', 'तारीख भरें'],
  days: ['Days before planned start', 'तय शुरुआत से कितने दिन पहले'],
  add: ['Add choice', 'सूची में जोड़ें'],
  remove: ['Remove', 'हटाएँ'],
  removeAsk: ['Remove this choice from the list?', 'यह पसंद सूची से हटाएँ?'],
  selected: ['Chosen', 'चुन लिया'],
  done: ['Mark chosen', 'चुन लिया है'],
  undo: ['Reopen', 'फिर खोलें'],
  invalid: [
    'Enter a date or choose a stage and enter whole days.',
    'तारीख भरें या चरण चुनकर पूरे दिन भरें।',
  ],
  missing: ['Planned start unavailable', 'तय शुरुआत उपलब्ध नहीं'],
  late: ['Overdue choices', 'फ़ैसले में देरी'],
  error: ['Could not save. Check storage and retry.', 'सहेज नहीं सके। जगह जाँचकर फिर कोशिश करें।'],
  receipt: ['Brand, grade and photos (optional)', 'ब्रांड, ग्रेड और फ़ोटो (वैकल्पिक)'],
  brand: ['Brand', 'ब्रांड'],
  grade: ['Grade', 'ग्रेड'],
  week: ['Manufacture week', 'निर्माण का सप्ताह'],
  year: ['Manufacture year', 'निर्माण का साल'],
  age: ['Age on receipt (days)', 'मिलने के दिन उम्र (दिन)'],
  why: [
    'Age uses the Monday–Sunday manufacturing week. The exact day is unknown.',
    'उम्र सोमवार से रविवार के सप्ताह से निकली है। सही दिन मालूम नहीं है।',
  ],
  bad: [
    'Check the manufacture week and year against the receipt date.',
    'मिलने की तारीख के हिसाब से निर्माण का सप्ताह और साल जाँचें।',
  ],
  photos: ['Bag and bill photos (up to 3)', 'बोरी और बिल की फ़ोटो (अधिकतम 3)'],
};
export const selectText = (k: keyof typeof text, lang: SiteLanguage) =>
  text[k][lang === 'hi' ? 1 : 0];
