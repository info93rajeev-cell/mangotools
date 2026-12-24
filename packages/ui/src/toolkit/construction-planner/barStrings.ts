import type { SiteLanguage } from './site/siteStrings.ts';

const labels = {
  direction: ['Main bars run along', 'मुख्य सरिये की दिशा'],
  length: ['Length', 'लंबाई'],
  width: ['Width', 'चौड़ाई'],
  confirm: ['Confirm bar direction', 'सरिये की दिशा पक्की करें'],
  ends: ['Top bar ends', 'ऊपरी सरिये के सिरे'],
  straight: ['Straight', 'सीधे'],
  'l-both': ['L at both ends', 'दोनों सिरों पर L'],
  'u-both': ['U at both ends', 'दोनों सिरों पर U'],
  hook: [
    'Method A uses a closed rectangular link with a fixed 24d total allowance (IS 2502:1963, Table VIII A). It does not size individual hooks. Confirm the drawing angle before saving.',
    'विधि A में बंद आयताकार रिंग के लिए कुल 24d जुड़ता है (IS 2502:1963, तालिका VIII A)। हर हुक की लंबाई अलग नहीं निकलती। सहेजने से पहले ड्रॉइंग का कोण जाँचें।',
  ],
  angle: ['Drawing hook angle (record only)', 'ड्रॉइंग का हुक कोण (केवल रिकॉर्ड)'],
  query: ['Ask the engineer (saved note)', 'इंजीनियर से पूछें (नोट सहेजें)'],
  revision: ['Drawing revision (R0, R1…)', 'ड्रॉइंग संशोधन (R0, R1…)'],
  copy: ['Copy member', 'हिस्से की कॉपी बनाएँ'],
  duplicate: [
    'This mark already exists. Saving both counts both quantities. Continue?',
    'यह निशान पहले से है। सहेजने पर दोनों की मात्रा जुड़ जाएगी। जारी रखें?',
  ],
  review: [
    'Check the highlighted bar details and confirm missing directions before saving.',
    'सहेजने से पहले सरिये का विवरण और बची हुई दिशाएँ जाँचें।',
  ],
  laps: ['Laps per bar (optional)', 'हर सरिये के जोड़ (वैकल्पिक)'],
  legMismatch: [
    'Enter a positive top extension for bent ends. Leave it blank or zero for straight ends.',
    'मुड़े सिरों के लिए ऊपर का बढ़ाव शून्य से अधिक भरें। सीधे सिरों के लिए खाली छोड़ें या शून्य भरें।',
  ],
  lapCount: ['Laps', 'जोड़'],
  lapLength: ['Length per lap (mm)', 'हर जोड़ की लंबाई (mm)'],
  main: ['Main', 'मुख्य'],
  ties: ['Ties', 'रिंग'],
  top: ['Top', 'ऊपर'],
  bottom: ['Bottom', 'नीचे'],
  stirrups: ['Stirrups', 'रिंग'],
  distribution: ['Distribution', 'वितरण'],
  bottomMeshX: ['Mesh X', 'जाली X'],
  bottomMeshY: ['Mesh Y', 'जाली Y'],
  dowels: ['Dowels', 'जोड़ के सरिये'],
  excluded: [
    'Lap/anchorage not included as a separate allowance in the estimate.',
    'अनुमान में लैप या सहारे के लिए अलग से लंबाई नहीं जोड़ी गई है।',
  ],
  notForCuttingBanner: [
    'bar rows are blocked. Check each warning before cutting.',
    'पंक्तियों में कटाई रोकी गई है। काटने से पहले हर चेतावनी जाँचें।',
  ],
  overlapRule: [
    'Concrete is counted with full beam depth and full slab area, so the small part where they meet is counted twice. Beam and column joints are not added.',
    'कंक्रीट में बीम की पूरी गहराई और छत का पूरा क्षेत्र गिना है, इसलिए दोनों के मिलने का छोटा हिस्सा दो बार गिना है। बीम-कॉलम के जोड़ अलग से नहीं जोड़े हैं।',
  ],
  belowMin: [
    'Below the usual IS 456 minimum. Check with the engineer.',
    'IS 456 की सामान्य न्यूनतम सीमा से कम है। इंजीनियर से पूछें।',
  ],
  aboveMax: [
    'Wider than the usual IS 456 maximum spacing. Check with the engineer.',
    'IS 456 की सामान्य अधिकतम दूरी से ज़्यादा है। इंजीनियर से पूछें।',
  ],
  legCheck: [
    'Confirm leg lengths on the drawing before bending.',
    'मोड़ने से पहले ड्रॉइंग पर भुजाओं की लंबाई जाँचें।',
  ],
  allowance: ['Bend allowance B', 'मोड़ का भत्ता B'],
  inside: ['Inside', 'अंदर'],
  outside: ['Outside', 'बाहर'],
  hookAngle: ['Hook angle', 'हुक कोण'],
  noDrawing: ['No linked drawing', 'ड्रॉइंग नहीं जुड़ी'],
  noRevision: ['Revision not recorded', 'संशोधन दर्ज नहीं है'],
  details: ['Bar details', 'सरिये का विवरण'],
  lapError: [
    'Enter a positive whole count and length together. Do not combine a column lap with an end extension.',
    'धनात्मक पूर्ण संख्या और लंबाई साथ भरें। कॉलम में जोड़ और सिरा बढ़ाना एक साथ न भरें।',
  ],
  methodB: ['Site practice', 'साइट विधि'],
  bent: ['End bend', 'सिरे का मोड़'],
  noLap: ['No lap included', 'जोड़ शामिल नहीं'],
  long: [
    'Main bars run along the longer side. Check the drawing.',
    'मुख्य सरिये लंबी दिशा में हैं। ड्रॉइंग जाँचें।',
  ],
  none: ['Choose…', 'चुनें…'],
} as const;
export type BarKey = keyof typeof labels;
export const barText = (key: BarKey, lang: SiteLanguage = 'en') =>
  labels[key][lang === 'hi' ? 1 : 0];
export const descriptionGroups: Record<string, string> = {
  'Bottom mesh X direction': 'bottomMeshX',
  'Bottom mesh Y direction': 'bottomMeshY',
  'Longitudinal main bars': 'main',
  'Lateral ties': 'ties',
  'Shear stirrups': 'stirrups',
  'Top hanger bars': 'top',
  'Bottom tension bars': 'bottom',
  'Main slab reinforcement': 'main',
  'Distribution reinforcement': 'distribution',
  'Column dowels': 'dowels',
};
export const groupsHindi: Record<string, string> = {
  bottomMeshX: 'निचली जाली X',
  bottomMeshY: 'निचली जाली Y',
  main: 'मुख्य सरिया',
  top: 'ऊपरी सरिया',
  bottom: 'निचला सरिया',
  ties: 'रिंग',
  stirrups: 'रिंग',
  distribution: 'वितरण सरिया',
  dowels: 'जोड़ के सरिये',
};
export const dimsHindi: Record<string, string> = {
  span: 'फैलाव',
  bendAllowanceB: 'मोड़ का भत्ता B',
  length: 'लंबाई',
  leg: 'भुजा',
  extension: 'बढ़ाव',
  A_inside: 'अंदर की भुजा A',
  E_inside: 'अंदर की भुजा E',
  a_out: 'बाहरी भुजा A',
  b_out: 'बाहरी भुजा B',
  hook: 'हुक',
  internalRadius: 'भीतरी त्रिज्या',
};
