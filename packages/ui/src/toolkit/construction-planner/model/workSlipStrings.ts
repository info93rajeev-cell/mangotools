import type { BiText } from '../site/siteStrings.ts';

export const workSlipStrings = {
  openBtn: { hi: 'काम की पर्ची', en: 'Work slip' },
  title: { hi: 'काम की पर्ची', en: 'Work slip' },
  projectLabel: { hi: 'प्रोजेक्ट', en: 'Project' },
  floorLabel: { hi: 'मंज़िल', en: 'Floor' },
  roomLabel: { hi: 'कमरा', en: 'Room' },
  tradeLabel: { hi: 'काम', en: 'Trade' },
  dateLabel: { hi: 'तारीख़', en: 'Date' },
  imageAlt: {
    hi: 'चुने हुए हिस्सों का 3D चित्र',
    en: '3D picture of the chosen parts',
  },
  doneHeading: { hi: 'पूरा हुआ', en: 'Done' },
  runningHeading: { hi: 'चालू काम', en: 'Running' },
  tomorrowHeading: { hi: 'कल का काम', en: 'Tomorrow' },
  emptyList: { hi: 'कोई हिस्सा नहीं', en: 'No parts' },
  nextStepLabel: { hi: 'अगला कदम', en: 'Next step' },
  mustFinishFirstLabel: { hi: 'पहले पूरा करें', en: 'Finish first' },
  noteLineLabel: { hi: 'कारीगर का नोट', en: 'Worker note' },
  shareBtn: { hi: 'शेयर करें', en: 'Share' },
  printBtn: { hi: 'प्रिंट', en: 'Print' },
  closeBtn: { hi: 'बंद करें', en: 'Close' },
  statusShared: { hi: 'पर्ची शेयर की गई।', en: 'Work slip shared.' },
  statusDownloadedCopied: {
    hi: 'चित्र डाउनलोड हो गया और टेक्स्ट कॉपी हो गया। अब WhatsApp में भेजें।',
    en: 'Picture downloaded and text copied. Paste it into WhatsApp.',
  },
  statusCopied: {
    hi: 'टेक्स्ट कॉपी हो गया। अब WhatsApp में भेजें।',
    en: 'Text copied. Paste it into WhatsApp.',
  },
  statusShareFailed: {
    hi: 'शेयर नहीं हो सका। आप प्रिंट कर सकते हैं।',
    en: 'Could not share. You can use Print instead.',
  },
  noWebglNote: {
    hi: 'बिना 3D चित्र के काम की सूची नीचे दी गई है।',
    en: 'Work list is shown below without a 3D picture.',
  },
  footerNote: {
    hi: 'यह पर्ची केवल चुने हुए हिस्से के लिए है। कोई खर्च, मज़दूरी या फ़ोन नंबर इसमें नहीं है।',
    en: 'This slip shows only the chosen scope. No money, wages or phone numbers are included.',
  },
} as const satisfies Record<string, BiText>;
