import type { SiteLanguage } from './site/siteStrings.ts';

const labels = {
  ask: ['Cut?', 'काटें?'],
  no: ['No', 'नहीं'],
  check: ['Check first', 'पहले जाँचें'],
  confirmed: ['Confirmed', 'पुष्टि हुई'],
  stop: ['✕ DO NOT CUT', '✕ न काटें'],
  beam: [
    'Anchorage at both supports not confirmed. Do not cut.',
    'दोनों सहारों के अंदर सरिये की लंबाई पक्की नहीं है। अभी न काटें।',
  ],
  column: [
    'Enter the column lap or dowel length before confirming.',
    'पहले कॉलम के लैप या जोड़ के सरिये की लंबाई भरें।',
  ],
  query: ['Resolve the open question with the engineer first.', 'पहले इंजीनियर से सवाल का जवाब लें।'],
  over: [
    'Longer than the # m stock bar. Ask the engineer for a lap and individual cut lengths.',
    ' # m के सरिये से लंबा है। इंजीनियर से लैप और हर टुकड़े की लंबाई पूछें।',
  ],
  drawing: ['Drawing', 'ड्रॉइंग'],
  stockMm: ['Stock length (mm)', 'सरिये की लंबाई (mm)'],
  evidence: [
    'Support entries record a check only. The calculated length is unchanged.',
    'सहारे की लंबाइयाँ जाँच का रिकॉर्ड हैं। गणना की लंबाई नहीं बदली है।',
  ],
  stockSaved: ['Saved stock length', 'सहेजी गई लंबाई'],
  stock: ['Stock length (m)', 'बाज़ार के सरिये की लंबाई (m)'],
  advice: [
    '12 m is a suggestion. Check with the supplier. Changing stock clears row confirmations.',
    '12 m एक सुझाव है। सप्लायर से जाँचें। लंबाई बदलने पर पंक्तियों की पुष्टि हट जाएगी।',
  ],
  save: ['Save stock length', 'सरिये की लंबाई सहेजें'],
  name: ['Checked by', 'जाँचने वाले का नाम'],
  date: ['Check date', 'जाँच की तारीख'],
  start: ['Inside first support (mm)', 'पहले सहारे में (mm)'],
  end: ['Inside second support (mm)', 'दूसरे सहारे में (mm)'],
  tick: [
    'I verified this exact cutting length, bends, hooks and laps against the drawing.',
    'मैंने काटने की यही लंबाई, मोड़, हुक और लैप ड्रॉइंग से जाँचे हैं।',
  ],
  supports: [
    'Both support lengths must already be included in the displayed length. These entries record your check and do not change the estimate.',
    'दिखाई गई लंबाई में दोनों सहारों की लंबाई पहले से शामिल होनी चाहिए। ये मान केवल जाँच का रिकॉर्ड हैं। इनसे अनुमान नहीं बदलता।',
  ],
  confirm: ['Confirm this row', 'इस पंक्ति की पुष्टि करें'],
  undo: ['Remove confirmation', 'पुष्टि हटाएँ'],
  fail: [
    'Check the values and the current revision. Nothing was saved.',
    'मान और मौजूदा संशोधन जाँचें। कुछ सहेजा नहीं गया।',
  ],
  hook: ['Hook length not sized. Ask the engineer.', 'हुक की लंबाई तय नहीं है। इंजीनियर से पूछें।'],
  footCover: [
    'Footing cover is below 50 mm (IS 456, 26.4.2.2). Check with the engineer.',
    'फुटिंग का कवर 50 mm से कम है (IS 456, 26.4.2.2)। इंजीनियर से पूछें।',
  ],
  edge: [
    'For soil footings check at least 150 mm at the edge (IS 456, 34.1.2).',
    'मिट्टी पर फुटिंग के किनारे की मोटाई कम से कम 150 mm जाँचें (IS 456, 34.1.2)।',
  ],
  mesh: ['Confirm footing mesh spacing with the engineer.', 'फुटिंग की जाली की दूरी इंजीनियर से जाँचें।'],
  cover: [
    'Check column cover with the engineer. Minimum here is # mm (IS 456, 26.4.2.1).',
    'कॉलम का कवर इंजीनियर से जाँचें। यहाँ न्यूनतम # mm है (IS 456, 26.4.2.1)।',
  ],
  bars: [
    'Check the minimum of four bars in a rectangular column (IS 456, 26.5.3.1).',
    'आयताकार कॉलम में कम से कम चार सरिये जाँचें (IS 456, 26.5.3.1)।',
  ],
  diameter: [
    'Check the 12 mm minimum column bar diameter (IS 456, 26.5.3.1).',
    'कॉलम में सरिये का न्यूनतम व्यास 12 mm जाँचें (IS 456, 26.5.3.1)।',
  ],
  area: [
    'Steel below 0.8% of gross column area. Check with the engineer (IS 456, 26.5.3.1).',
    'स्टील का क्षेत्रफल कॉलम के कुल क्षेत्रफल के 0.8% से कम है। इंजीनियर से पूछें (IS 456, 26.5.3.1)।',
  ],
  ties: [
    'Tie pitch exceeds # mm. Check with the engineer (IS 456, 26.5.3.2).',
    'टाई की दूरी # mm से अधिक है। इंजीनियर से पूछें (IS 456, 26.5.3.2)।',
  ],
  stirrups: [
    'Check vertical stirrup spacing against 300 mm and 0.75 × estimated effective depth (IS 456, 26.5.1.5).',
    'रिंग की दूरी 300 mm और अनुमानित प्रभावी गहराई के 0.75 गुना से जाँचें (IS 456, 26.5.1.5)।',
  ],
} as const;
export type CutKey = keyof typeof labels;
export function cutText(key: CutKey, lang: SiteLanguage = 'en', value?: number) {
  return labels[key][lang === 'hi' ? 1 : 0].replace('#', String(value));
}
