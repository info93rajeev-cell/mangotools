import type { BiText, SiteLanguage } from './siteStrings.ts';

/** Words about whole projects: the sample, removing one, and restoring a backup. */
export const projectStrings = {
  seeSample: { hi: 'पहले उदाहरण घर देखें', en: 'See a sample house first' },
  resetSample: { hi: 'उदाहरण नया करें', en: 'Reset sample' },
  sampleBanner: { hi: 'यह उदाहरण है, आपका घर नहीं।', en: 'This is a sample, not your house.' },
  startMine: { hi: 'अपना घर शुरू करें', en: 'Start my house' },
  deleteProject: { hi: 'प्रोजेक्ट हटाएँ', en: 'Delete project' },
  deleteAskFmt: (name: string, lang: SiteLanguage) =>
    lang === 'hi' ? `“${name}” को हमेशा के लिए हटाएँ?` : `Delete “${name}” for good?`,
  deleteBody: {
    hi: 'इस फ़ोन या कंप्यूटर से इसकी सारी एंट्री, फ़ोटो और ड्रॉइंग मिट जाएँगी। इसे वापस नहीं लाया जा सकता, इसलिए पहले बैकअप लें।',
    en: 'All its entries, photos and drawings are removed from this device. This cannot be undone, so take a backup first.',
  },
  deleteYes: { hi: 'हाँ, हटाएँ', en: 'Yes, delete' },
  backupFirst: { hi: 'पहले बैकअप लें', en: 'Take a backup first' },
  imported: {
    hi: 'बैकअप खुल गया। प्रोजेक्ट वापस आ गया।',
    en: 'Backup opened. Your project is back.',
  },
  unsortedFmt: (count: number, lang: SiteLanguage) =>
    lang === 'hi'
      ? `बिना छाँटी: ${count} शीट। इनका प्रकार चुनें।`
      : `Unsorted: ${count} ${count === 1 ? 'sheet' : 'sheets'}. Set the type.`,
  noModelTitle: { hi: '3D के लिए इंजीनियर की ड्रॉइंग चाहिए', en: '3D needs your engineer’s drawings' },
  noModelBody: {
    hi: 'तब तक फ़ोटो और मज़दूर की पर्ची “काम” में मिलेगी।',
    en: 'Until then, photos and slips for workers are under Work.',
  },
  openWork: { hi: 'काम खोलें', en: 'Open Work' },
  showSample: { hi: 'उदाहरण देखें', en: 'See the sample' },
  choosePlan: { hi: 'नक्शे की फ़ोटो या PDF चुनें', en: 'Choose a photo or PDF of the plan' },
  moreInfo: { hi: 'और जानकारी', en: 'More details' },
  openDrawings: { hi: 'ड्रॉइंग खोलें', en: 'Open drawings' },
  fillFromSchedule: { hi: 'ड्रॉइंग की तालिका से भरें', en: 'Fill from the drawing schedule' },
  addPart: { hi: 'हिस्सा जोड़ें', en: 'Add a part' },
  markedFmt: (marked: number, done: number, lang: SiteLanguage) =>
    lang === 'hi'
      ? `${marked} हिस्से नक्शे पर चिह्नित, ${done} का हिसाब हुआ`
      : `${marked} parts marked on the drawings, ${done} calculated`,
} as const satisfies Record<string, BiText | ((...args: never[]) => string)>;
