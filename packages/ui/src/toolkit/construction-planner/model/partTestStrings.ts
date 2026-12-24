import type { BiText } from '../site/siteStrings.ts';

export const partTestStrings = {
  heading: { hi: 'जाँच का नतीजा', en: 'Test result' },
  leakAsk: { hi: 'कहीं लीकेज मिला?', en: 'Was any leak found?' },
  passAsk: { hi: 'जाँच पास हुई?', en: 'Did it pass the test?' },
  yes: { hi: 'हाँ', en: 'Yes' },
  no: { hi: 'नहीं', en: 'No' },
  whoTested: { hi: 'किसने जाँचा (ज़रूरी)', en: 'Tested by (required)' },
  numbers: { hi: 'मीटर की रीडिंग (हो तो लिखें)', en: 'Meter readings (if you have them)' },
  pressure: { hi: 'दबाव (kg/cm²)', en: 'Pressure (kg/cm²)' },
  pressureHint: {
    hi: 'दबाव पाइप कंपनी की शीट या इंजीनियर से लें।',
    en: 'Take the pressure from the pipe maker’s sheet or the engineer.',
  },
  minutes: { hi: 'कितने मिनट', en: 'Minutes held' },
  insulation: { hi: 'इंसुलेशन (MΩ)', en: 'Insulation (MΩ)' },
  earthOhm: { hi: 'अर्थ रीडिंग (Ω)', en: 'Earth reading (Ω)' },
  earthOhmHint: {
    hi: 'सही सीमा बिजली कंपनी या इंजीनियर बताएँगे।',
    en: 'The supply company or the engineer sets the limit.',
  },
  earthJoined: { hi: 'अर्थ तार जुड़ा है', en: 'Earth wire is joined' },
  rccbTripped: { hi: 'RCCB ने बिजली काटी', en: 'RCCB cut the power' },
  passedWord: { hi: 'जाँच पास', en: 'Test passed' },
  leakFound: { hi: 'लीकेज मिला', en: 'Leak found' },
  testFailed: { hi: 'जाँच पास नहीं हुई', en: 'The test failed' },
  earthOpen: { hi: 'अर्थ तार नहीं जुड़ा', en: 'The earth wire is not joined' },
  rccbDead: { hi: 'RCCB ने बिजली नहीं काटी', en: 'The RCCB did not cut the power' },
  lowInsulation: {
    hi: 'इंसुलेशन 1 MΩ से कम है। बिजली चालू न करें, खराब तार ढूँढें।',
    en: 'Insulation is below 1 MΩ. Do not switch on. Find the faulty wire.',
  },
  askResult: { hi: 'पहले जाँच का नतीजा चुनें।', en: 'Choose the test result first.' },
  askTester: { hi: 'किसने जाँचा, उसका नाम लिखें।', en: 'Write who did the test.' },
  badNumber: { hi: 'रीडिंग सिर्फ़ अंकों में लिखें।', en: 'Write readings as numbers.' },
  savedFault: {
    hi: 'जाँच पास नहीं हुई, इसलिए कदम पूरा नहीं हुआ। यह कमी में लिख दिया है। ठीक करके दोबारा जाँचें।',
    en: 'The test did not pass, so this step is not done. It is saved as a fault. Repair it and test again.',
  },
} as const satisfies Record<string, BiText>;
