import type { BiText, SiteLanguage } from './siteStrings.ts';

const plain = (value: number) => String(Math.round(value * 100) / 100);

/** Stage ids are the same in every project, so a draft is named by both. */
export const stageDraftKey = (projectId: string | undefined, stageId: string) =>
  `${projectId ?? ''}:${stageId}`;

/** Words for the order of work, what holds it up, and low cube results. */
export const stageFlowStrings = {
  gradeLabel: {
    hi: 'कंक्रीट का ग्रेड (ड्रॉइंग देखकर पक्का करें)',
    en: 'Concrete grade (confirm from the drawing)',
  },
  gradePick: { hi: 'ग्रेड चुनें', en: 'Choose the grade' },
  gradeFirst: {
    hi: 'पहले ग्रेड चुनें। उसके बिना नतीजा पास है या कम, यह नहीं बताया जा सकता।',
    en: 'Choose the grade first. Without it nobody can say whether a result is enough.',
  },
  gradeOfSlabFirst: {
    hi: 'पहले छत की ढलाई वाला चरण खोलकर कंक्रीट का ग्रेड चुनें।',
    en: 'First open the slab concreting stage and choose its concrete grade.',
  },
  cubeTooHigh: {
    hi: 'यह ताकत सही नहीं लगती। लैब की रिपोर्ट देखें।',
    en: 'This strength does not look right. Check the lab report.',
  },
  cubeTooEarlyFmt: (days: number, date: string, lang: 'hi' | 'en') =>
    lang === 'hi'
      ? `${days} दिन का नतीजा ${date} से पहले नहीं आ सकता।`
      : `A ${days}-day result cannot exist before ${date}.`,
  partsLeft: {
    hi: 'इस चरण के कुछ हिस्से अभी बाकी हैं। फिर भी पूरा करना हो तो इंजीनियर नाम और कारण लिखे।',
    en: 'Some parts of this stage are not finished. To close it anyway, an engineer writes a name and a reason.',
  },
  pourRegister: { hi: 'ढलाई और क्यूब रजिस्टर', en: 'Pour and cube register' },
  colPour: { hi: 'ढलाई', en: 'Pour' },
  colDate: { hi: 'तारीख़', en: 'Date' },
  colGrade: { hi: 'ग्रेड', en: 'Grade' },
  colDay7: { hi: '7 दिन (N/mm²)', en: '7 days (N/mm²)' },
  colDay28: { hi: '28 दिन (N/mm²)', en: '28 days (N/mm²)' },
  colBy: { hi: 'किसने जाँचा', en: 'Checked by' },
  notWritten: { hi: 'लिखा नहीं', en: 'Not written' },
  low: { hi: 'कम', en: 'low' },
  gradeHelp: {
    hi: 'ड्रॉइंग में दूसरा ग्रेड लिखा हो तो बदलें।',
    en: 'Change it if the drawing gives another grade.',
  },
  cubeLowTitle: {
    hi: 'क्यूब की ताकत कम आई है। बल्ली न खोलें और ऊपर का काम रोकें। इंजीनियर से लिखित सलाह लें।',
    en: 'The cube strength is low. Keep the props in and stop work above. Get the engineer’s advice in writing.',
  },
  cubeLowShort: { hi: 'क्यूब की ताकत कम', en: 'Low cube strength' },
  cubeLimitNote: {
    hi: 'यह हद आम नियम से है। आपके घर के लिए सही हद इंजीनियर से पक्की करें।',
    en: 'This limit is a general rule. Have your engineer confirm it for your building.',
  },
  cubeLowFmt: (value: string, day: 'day7' | 'day28', limit: number, lang: SiteLanguage) => {
    const days = day === 'day7' ? 7 : 28;
    return lang === 'hi'
      ? `${days} दिन की ताकत ${value} N/mm², कम से कम ${plain(limit)} चाहिए`
      : `${days}-day strength ${value} N/mm², at least ${plain(limit)} is needed`;
  },
  cubeReminderFmt: (stage: string, days: number, lang: SiteLanguage) =>
    lang === 'hi'
      ? `${stage}: लैब से ${days} दिन की क्यूब रिपोर्ट लें और ताकत (N/mm²) लिखें`
      : `${stage}: get the lab’s ${days}-day cube report and write the strength (N/mm²)`,
  cubeAnswerBtn: { hi: 'इंजीनियर की सलाह लिखें', en: 'Write the engineer’s advice' },
  cubeAnswerWhy: { hi: 'क्या सलाह दी?', en: 'What did the engineer advise?' },
  cubeAnswered: {
    hi: 'कम ताकत पर इंजीनियर की सलाह लिखी है।',
    en: 'The engineer’s advice on the low strength is on record.',
  },
  cubePropsLowFmt: (grade: string, limit: number, lang: SiteLanguage) =>
    lang === 'hi'
      ? `यह ताकत बहुत कम है। ${grade} कंक्रीट की 70% ताकत (${plain(limit)} N/mm²) से पहले बल्ली खोलना यहाँ दर्ज नहीं होगा।`
      : `This strength is too low. Early removal is not recorded below 70% of ${grade} concrete (${plain(limit)} N/mm²).`,
  ready: { hi: 'शुरू कर सकते हैं', en: 'Ready to start' },
  earlier: { hi: 'पहले का काम बाकी', en: 'Earlier work is pending' },
  stopped: { hi: 'रुका है: जाँच बाकी', en: 'On hold: check pending' },
  notBeforeFmt: (date: string, lang: SiteLanguage) =>
    lang === 'hi' ? `${date} से पहले नहीं` : `Not before ${date}`,
  notReadyTitle: { hi: 'अभी शुरू नहीं हो सकता। पहले:', en: 'It cannot start yet. First:' },
  openFirst: { hi: 'पहले यह काम खोलें', en: 'Open that work first' },
  undoStart: { hi: 'गलती से शुरू हुआ? वापस करें', en: 'Started by mistake? Undo' },
  undoStartAskFmt: (stage: string, lang: SiteLanguage) =>
    lang === 'hi'
      ? `“${stage}” को “शुरू नहीं” पर लौटाएँ? शुरू की तारीख़ हट जाएगी, जाँच के टिक बने रहेंगे।`
      : `Set “${stage}” back to not started? The start date is removed and the ticks stay.`,
  undoStartYes: { hi: 'हाँ, वापस करें', en: 'Yes, undo' },
  pourDateStaysFmt: (date: string, lang: SiteLanguage) =>
    lang === 'hi'
      ? `ढलाई की तारीख़ ${date} ही रहेगी। बदलनी हो तो काम पूरा करके “ढलाई की तारीख़ सुधारें” दबाएँ।`
      : `The pour date stays ${date}. To change it, finish the stage and use “Correct the pour date”.`,
  wholeHouse: { hi: 'पूरा घर', en: 'Whole house' },
  shieldLegend: {
    hi: 'ढाल का निशान = इंजीनियर की जाँच ज़रूरी',
    en: 'Shield = engineer’s check needed',
  },
  countAllColumns: {
    hi: 'पूरे घर के कॉलम (सभी मंज़िल)',
    en: 'Columns of the whole house (all floors)',
  },
  countAllParts: {
    hi: 'पूरे घर के हिस्से (सभी मंज़िल)',
    en: 'Parts of the whole house (all floors)',
  },
  countMismatchFmt: (list: string, model: string, lang: SiteLanguage) =>
    lang === 'hi'
      ? `गिनती मेल नहीं खाती: सूची में ${list}, 3D में ${model}। इंजीनियर से मिलाएँ।`
      : `Counts do not match: list ${list}, 3D ${model}. Check with the engineer.`,
  modelAhead: {
    hi: '3D में यह काम पूरा दर्ज है, पर चरण शुरू नहीं है। जाँचें।',
    en: '3D shows this work done, but the stage is not started. Please check.',
  },
  waitHelp: {
    hi: 'पिछले काम के बाद इतने दिन रुकें, ताकि वह पक जाए या सूख जाए।',
    en: 'Days to wait after the earlier work, so that it cures or dries.',
  },
  missedTitle: { hi: 'इन दिनों की हाज़िरी नहीं लगी', en: 'Attendance is missing for these days' },
  markNow: { hi: 'अभी लगाएँ', en: 'Mark now' },
  noWork: { hi: 'काम बंद था', en: 'No work that day' },
  save: { hi: 'सहेजें', en: 'Save' },
  draftBack: { hi: 'अधूरी एंट्री वापस लाई गई', en: 'Your unfinished entry is back' },
  draftClear: { hi: 'साफ़ करें', en: 'Clear' },
} as const satisfies Record<string, BiText | ((...args: never[]) => string)>;
