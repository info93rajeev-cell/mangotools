import type { SiteLanguage } from '../site/siteStrings.ts';

const text: Record<string, [string, string]> = {
  title: ['Add the other work of this room', 'कमरे का बाकी काम जोड़ें'],
  hint: [
    'Position is only a picture, not taken from a drawing.',
    'जगह सिर्फ़ समझाने के लिए है, नक्शे से नहीं ली गई।',
  ],
  choose: ['Choose a room', 'कमरा चुनें'],
  optional: ['Optional details', 'वैकल्पिक जानकारी'],
  circuit: ['Circuit number', 'सर्किट नंबर'],
  wire: ['Wire size', 'तार का साइज़'],
  breaker: ['Breaker', 'ब्रेकर'],
  pipe: ['Pipe size', 'पाइप का साइज़'],
  slope: ['Slope', 'ढलान'],
  repeat: [
    'Copy these choices and details to other floors',
    'यही काम और जानकारी दूसरी मंज़िलों पर भी लागू करें',
  ],
  warning: [
    'This replaces the selected rooms’ previous choices and details.',
    'इससे चुने कमरों का पिछला चयन और जानकारी बदल जाएँगे।',
  ],
  save: ['Save room work', 'कमरे का काम सहेजें'],
  saved: ['Saved. Open 3D progress to record work.', 'सहेजा गया। काम दर्ज करने के लिए 3D प्रगति खोलें।'],
  failed: [
    'Could not save. Check the room and try again.',
    'सहेजा नहीं गया। कमरा जाँचें और फिर कोशिश करें।',
  ],
  remove: ['Remove these parts and their recorded work?', 'ये हिस्से और इनका दर्ज काम हटाएँ?'],
  steps: ['Recorded steps', 'दर्ज चरण'],
  yes: ['Remove and save', 'हटाकर सहेजें'],
  cancel: ['Cancel', 'रद्द करें'],
};
export const workText = (key: string, lang: SiteLanguage) => text[key][lang === 'hi' ? 1 : 0];
