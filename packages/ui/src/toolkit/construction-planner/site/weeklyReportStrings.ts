import type { BiText, SiteLanguage } from './siteStrings.ts';

export const weeklyReportStrings = {
  openBtn: { hi: 'हफ़्ते की रिपोर्ट', en: 'Weekly report' },
  title: { hi: 'हफ़्ते की रिपोर्ट', en: 'Weekly report' },
  weekLabel: { hi: 'हफ़्ता (सोमवार से)', en: 'Week starting' },
  audienceLabel: { hi: 'किसके लिए', en: 'For' },
  audienceOwner: { hi: 'मकान मालिक / परिवार', en: 'Home owner / family' },
  audienceCrew: { hi: 'ठेकेदार / कारीगर', en: 'Contractor / worker' },
  includeMoneyLabel: { hi: 'पैसे दिखाएँ', en: 'Include money' },
  notRecorded: { hi: 'दर्ज नहीं', en: 'Not recorded' },
  workDone: { hi: 'पूरा हुआ काम', en: 'Work done' },
  workRunning: { hi: 'चालू काम', en: 'Work running' },
  lateWork: { hi: 'देरी से चल रहा काम', en: 'Late work' },
  heldUpBy: { hi: 'रुका काम', en: 'Held up by' },
  houseLateFmt: (days: number, lang: SiteLanguage) =>
    lang === 'hi'
      ? `घर अभी तय समय से ${days} दिन पीछे है।`
      : `The house is ${days} ${days === 1 ? 'day' : 'days'} behind plan.`,
  workerDays: { hi: 'मज़दूर दिन', en: 'Worker days' },
  materialsReceived: { hi: 'आया हुआ सामान', en: 'Material received' },
  moneyPaid: { hi: 'इस हफ़्ते दिया पैसा', en: 'Paid this week' },
  moneyDue: { hi: 'अब तक का कुल देना बाकी', en: 'Still to pay in total' },
  openFaults: { hi: 'खुली कमियाँ', en: 'Open faults' },
  nextWeekPlan: { hi: 'अगले हफ़्ते की योजना', en: 'Plan for next week' },
  photosHeading: { hi: 'तस्वीरें (अधिकतम 4 चुनें)', en: 'Photos (pick up to 4)' },
  noPhotos: { hi: 'अभी कोई तस्वीर उपलब्ध नहीं है।', en: 'No photos available yet.' },
  daysLateSuffix: { hi: 'दिन देरी', en: 'days late' },
  workerDaysUnit: { hi: 'दिन', en: 'days' },
  shareBtn: { hi: 'शेयर करें', en: 'Share' },
  printBtn: { hi: 'प्रिंट', en: 'Print' },
  copyTextBtn: { hi: 'टेक्स्ट कॉपी करें', en: 'Copy text' },
  closeBtn: { hi: 'बंद करें', en: 'Close' },
  statusShared: { hi: 'रिपोर्ट शेयर की गई।', en: 'Report shared.' },
  statusDownloaded: {
    hi: 'चित्र डाउनलोड हो गया। अब WhatsApp में भेजें।',
    en: 'Picture downloaded. You can send it on WhatsApp.',
  },
  statusCopied: { hi: 'टेक्स्ट कॉपी हो गया।', en: 'Text copied.' },
  statusFailed: {
    hi: 'शेयर नहीं हो सका। आप प्रिंट कर सकते हैं।',
    en: 'Could not share. You can use Print instead.',
  },
  localNote: {
    hi: 'यह रिपोर्ट आपके फ़ोन पर ही बनती है। कहीं अपलोड नहीं होती।',
    en: 'This report is built locally on your device. Nothing is uploaded.',
  },
  none: { hi: 'कोई नहीं', en: 'None' },
  emptyLate: { hi: 'कोई देरी नहीं।', en: 'Nothing late.' },
  emptyPlan: { hi: 'अगले हफ़्ते का काम तय नहीं है।', en: 'No work planned for next week yet.' },
} as const satisfies Readonly<
  Record<string, BiText | ((days: number, lang: SiteLanguage) => string)>
>;
