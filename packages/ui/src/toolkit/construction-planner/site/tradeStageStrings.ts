import type { BiText } from './siteStrings.ts';

export const tradeStageStrings = {
  fittingsEarly: {
    hi: 'पहले पाइप और तार का काम और प्लास्टर पूरा करें। तब तक अर्थिंग और तार का टेस्ट पूरा नहीं लिखा जा सकता।',
    en: 'Finish the pipes, wiring and plaster first. Until then the earthing and wiring tests cannot be written as done.',
  },
  leakTestMissing: {
    hi: 'इन पाइपों की लीकेज जाँच दर्ज नहीं है। प्लास्टर के बाद लीकेज ढूँढने के लिए दीवार तोड़नी पड़ेगी।',
    en: 'No leak test is recorded for these pipes. After plaster, finding a leak means breaking the wall.',
  },
  failedTestOpen: {
    hi: 'इन हिस्सों का टेस्ट फेल हुआ था और दोबारा पास नहीं हुआ है। ठीक कराकर दोबारा टेस्ट करें।',
    en: 'A test failed on these parts and has not been passed since. Repair them and test again.',
  },
  insulationLow: {
    hi: 'इंसुलेशन 1 MΩ से कम है। बिजली चालू न करें। खराब तार ठीक करें और दोबारा टेस्ट करें।',
    en: 'Insulation is below 1 MΩ. Do not switch on. Repair the wiring and test again.',
  },
  electric: { hi: 'बिजली', en: 'Electrical' },
  water: { hi: 'पानी और निकासी', en: 'Water and drains' },
  cover: { hi: 'दीवार बंद करने से पहले', en: 'Before the walls are closed' },
  photosIn3d: { hi: '3D में पाइप की फोटो', en: 'Pipe photos in 3D' },
  checkedBy: { hi: 'जाँचा', en: 'Checked by' },
  waitHelp: {
    hi: 'पिछले काम के बाद कितने दिन रुकना है',
    en: 'Days to wait after the work before',
  },
  recordHeading: { hi: 'टेस्ट किसने किया', en: 'Who did the test' },
  tester: { hi: 'जाँचने वाले का नाम', en: 'Tester’s name' },
  licence: { hi: 'लाइसेंस नंबर (हो तो)', en: 'Licence number (if any)' },
  pressure: { hi: 'दबाव (kg/cm²)', en: 'Pressure (kg/cm²)' },
  minutes: { hi: 'कितने मिनट', en: 'Minutes held' },
  insulation: { hi: 'सबसे कम इंसुलेशन (MΩ)', en: 'Lowest insulation (MΩ)' },
  earthOhm: { hi: 'अर्थ रीडिंग (Ω)', en: 'Earth reading (Ω)' },
  rccbMs: { hi: 'RCCB का समय (ms)', en: 'RCCB trip time (ms)' },
  earthNote: {
    hi: 'अर्थ की सही सीमा बिजली कंपनी या इंजीनियर बताएँगे।',
    en: 'The supply company or the engineer sets the earth limit.',
  },
  pressureNote: {
    hi: 'दबाव पाइप कंपनी की शीट या इंजीनियर से लें।',
    en: 'Take the pressure from the pipe maker’s sheet or the engineer.',
  },
  testsInPrint: { hi: 'पाइप और बिजली की जाँच', en: 'Pipe and electrical tests' },
} as const satisfies Record<string, BiText>;
