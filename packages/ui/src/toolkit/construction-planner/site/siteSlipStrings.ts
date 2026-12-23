import type { BiText, SiteLanguage } from './siteStrings.ts';

/** Words of the work slip and of stage photos, for houses with or without a 3D model. */
export const siteSlipStrings = {
  title: { hi: 'काम की पर्ची', en: 'Work slip' },
  faultTitle: { hi: 'ठीक करना है', en: 'Please repair' },
  work: { hi: 'काम', en: 'Work' },
  forWhom: { hi: 'किसके लिए', en: 'For' },
  days: { hi: 'तय तारीख़', en: 'Planned days' },
  first: { hi: 'पहले यह पूरा करें', en: 'Finish this first' },
  checks: { hi: 'जाँच बाकी', en: 'Checks to do' },
  faults: { hi: 'कमियाँ ठीक करनी हैं', en: 'Faults to repair' },
  fault: { hi: 'कमी', en: 'Fault' },
  sentOn: { hi: 'तारीख़', en: 'Date' },
  writtenOn: { hi: 'लिखी गई', en: 'Written on' },
  openBtn: { hi: 'पर्ची भेजें', en: 'Send slip' },
  sendBtn: { hi: 'भेजें', en: 'Send' },
  shareBtn: { hi: 'शेयर करें', en: 'Share' },
  copyBtn: { hi: 'टेक्स्ट कॉपी करें', en: 'Copy text' },
  tradePick: { hi: 'किसका काम', en: 'Whose job' },
  tradeAny: { hi: 'सब', en: 'All' },
  tradeNone: { hi: 'चुनें', en: 'Choose' },
  worker: { hi: 'नाम (वैकल्पिक)', en: 'Name (optional)' },
  noMoney: {
    hi: 'पर्ची में पैसे की कोई बात नहीं जाती।',
    en: 'The slip never shows any money.',
  },
  sent: { hi: 'भेज दिया।', en: 'Sent.' },
  downloaded: {
    hi: 'चित्र डाउनलोड हो गया। अब WhatsApp में भेजें।',
    en: 'The picture is downloaded. You can send it on WhatsApp.',
  },
  copied: { hi: 'टेक्स्ट कॉपी हो गया।', en: 'Text copied.' },
  failed: { hi: 'नहीं भेजा जा सका।', en: 'Could not send it.' },
  addPhoto: { hi: 'फ़ोटो जोड़ें', en: 'Add photo' },
  photos: { hi: 'इस काम की फ़ोटो', en: 'Photos of this work' },
  savePhotos: { hi: 'फ़ोटो सहेजें', en: 'Save photos' },
  photosFullFmt: (max: number, lang: SiteLanguage) =>
    lang === 'hi'
      ? `एक काम में ${max} फ़ोटो रहती हैं। नई जोड़ने के लिए पुरानी हटाएँ।`
      : `One stage keeps ${max} photos. Remove an old one to add another.`,
  removePhotoAsk: { hi: 'यह फ़ोटो हटाएँ?', en: 'Remove this photo?' },
  trades: {
    mason: { hi: 'राजमिस्त्री', en: 'Mason' },
    'bar-bender': { hi: 'सरिया कारीगर', en: 'Bar bender' },
    carpenter: { hi: 'बढ़ई / शटरिंग', en: 'Carpenter / shuttering' },
    plumber: { hi: 'प्लंबर', en: 'Plumber' },
    electrician: { hi: 'बिजली मिस्त्री', en: 'Electrician' },
    painter: { hi: 'पेंटर', en: 'Painter' },
    tiler: { hi: 'टाइल मिस्त्री', en: 'Tile layer' },
  },
} as const satisfies Record<
  string,
  BiText | Record<string, BiText> | ((...args: never[]) => string)
>;
