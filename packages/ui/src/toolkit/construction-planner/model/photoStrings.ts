import type { SiteLanguage } from '../site/siteStrings.ts';

const labels: Record<string, [string, string]> = {
  title: ['Work photos (up to 3)', 'काम की फ़ोटो (अधिकतम 3)'],
  camera: ['Take a photo', 'फ़ोटो खींचें'],
  gallery: ['Choose photos', 'फ़ोटो चुनें'],
  local: [
    'Saved on this device. Location and camera details are removed.',
    'इसी डिवाइस पर सहेजी जाती हैं। स्थान और कैमरे की जानकारी हटा दी जाती है।',
  ],
  busy: ['Preparing photos…', 'फ़ोटो तैयार हो रही हैं…'],
  limit: ['Choose up to three photos per step.', 'एक चरण के लिए अधिकतम तीन फ़ोटो चुनें।'],
  invalid: ['Could not read this photo. Try another image.', 'यह फ़ोटो नहीं खुली। दूसरी फ़ोटो चुनें।'],
  photo: ['Work photo', 'काम की फ़ोटो'],
  remove: ['Remove photo', 'फ़ोटो हटाएँ'],
  undo: ['Undo the last step and delete its photos?', 'पिछला चरण वापस लें और उसकी फ़ोटो हटाएँ?'],
  full: [
    'Device storage is full. Free space and try again. Your saved work is safe.',
    'डिवाइस में जगह नहीं है। जगह खाली करके फिर कोशिश करें। पहले का सहेजा काम सुरक्षित है।',
  ],
  failed: [
    'Could not save the change. Check device storage and retry.',
    'बदलाव सहेजा नहीं गया। डिवाइस में जगह जाँचें और फिर कोशिश करें।',
  ],
};
export const photoText = (key: string, lang: SiteLanguage) => labels[key][lang === 'hi' ? 1 : 0];
export function photoError(error: unknown, lang: SiteLanguage) {
  return photoText(
    error instanceof Error && /quota|storage full|disk full/i.test(`${error.name} ${error.message}`)
      ? 'full'
      : 'failed',
    lang,
  );
}
