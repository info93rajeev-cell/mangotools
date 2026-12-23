import type { SiteLanguage } from '../site/siteStrings.ts';

const words = {
  attach: ['Reattach drawing', 'ड्रॉइंग फिर जोड़ें'],
  title: ['DXF · Floor plan', 'DXF · मंज़िल का नक्शा'],
  intro: [
    'Use one file per floor. Draw a box around the plan or enter its corners. Leave the section outside.',
    'हर मंज़िल की अलग फ़ाइल लें। नक्शे के चारों ओर बॉक्स खींचें या कोने भरें। सेक्शन बाहर रखें।',
  ],
  box: ['Draw a box around the plan', 'नक्शे के चारों ओर बॉक्स बनाएँ'],
  boxOn: ['Drag on the drawing now', 'अब ड्रॉइंग पर उँगली खींचें'],
  layers: ['Layers and their use', 'परतें और उनका काम'],
  show: ['Show', 'दिखाएँ'],
  walls: ['Walls', 'दीवारें'],
  doors: ['Doors', 'दरवाज़े'],
  windows: ['Windows', 'खिड़कियाँ'],
  section: ['Section', 'सेक्शन'],
  labels: ['Room names', 'कमरों के नाम'],
  dimensions: ['Dimensions', 'माप'],
  ignore: ['Ignore', 'छोड़ें'],
  left: ['Left X', 'बायाँ X'],
  right: ['Right X', 'दायाँ X'],
  bottom: ['Bottom Y', 'नीचे Y'],
  top: ['Top Y', 'ऊपर Y'],
  length: ['Check one known length', 'एक जानी हुई लंबाई जाँचें'],
  declared: ['mm per drawing unit', 'मिमी प्रति इकाई'],
  unknown: ['Unknown scale', 'पैमाना अज्ञात'],
  compare: ['Written / scaled (mm)', 'लिखा हुआ / पैमाने से (मिमी)'],
  conflict: ['The lengths differ. Check the scale.', 'लंबाइयाँ अलग हैं। पैमाना जाँचें।'],
  level: ['Floor (0 = ground)', 'मंज़िल (0 = भूतल)'],
  drawingLength: ['Length in drawing units', 'ड्रॉइंग में लंबाई'],
  actualMm: ['Known length (mm)', 'सही लंबाई (मिमी)'],
  height: ['Enter heights in mm', 'ऊँचाई मिमी में भरें'],
  baseMm: ['Floor elevation', 'फ़र्श का स्तर'],
  wallMm: ['Wall height', 'दीवार की ऊँचाई'],
  doorMm: ['Door height', 'दरवाज़े की ऊँचाई'],
  sillMm: ['Window sill', 'खिड़की का निचला स्तर'],
  headMm: ['Window top', 'खिड़की का ऊपरी स्तर'],
  slab: [
    'Optional rectangular slab. Fill both values to include it.',
    'वैकल्पिक आयताकार स्लैब। जोड़ने के लिए दोनों माप भरें।',
  ],
  overhangMm: ['Overhang', 'बाहर निकला भाग'],
  thicknessMm: ['Slab thickness', 'स्लैब की मोटाई'],
  confirm: [
    'I checked the plan area, known length and heights.',
    'मैंने नक्शे का क्षेत्र, जानी हुई लंबाई और ऊँचाई जाँच ली है।',
  ],
  inspect: ['Review floor', 'मंज़िल जाँचें'],
  save: ['Confirm and save to 3D', 'पुष्टि करके 3D में सहेजें'],
  saved: [
    'Saved. Open Site → 3D progress. On phones, use Site → More → 3D progress.',
    'सहेजा गया। साइट → 3D प्रगति खोलें। फ़ोन पर साइट → और → 3D प्रगति खोलें।',
  ],
  rooms: ['Rooms', 'कमरे'],
  parts: ['Parts', 'हिस्से'],
  slabs: ['Slabs', 'स्लैब'],
  adjust: ['Individual windows · sill and top in mm', 'हर खिड़की का निचला और ऊपरी स्तर मिमी में'],
  questions: ['Questions for your architect', 'आर्किटेक्ट से पूछें'],
  access: ['Where is the entrance from outside?', 'बाहर से आने का दरवाज़ा कहाँ है?'],
  door: ['Where is the door?', 'दरवाज़ा कहाँ है?'],
  outside: ['Is there a window or opening to the outside?', 'बाहर की ओर खिड़की या खुला भाग कहाँ है?'],
  size: [
    'Written and clear inside sizes differ by over 2%. Which should we use? (written → inside, mm)',
    'लिखे माप और अंदर के साफ़ माप में 2% से ज़्यादा अंतर है। कौन सा माप लें? (लिखा → अंदर, मिमी)',
  ],
  steps: [
    'Can you check the section stairs? Tread / rise in mm',
    'सेक्शन की सीढ़ी जाँचेंगे? पायदान / ऊँचाई मिमी में',
  ],
  threshold: ['Review below 250 / above 190', '250 से कम / 190 से अधिक जाँचें'],
  unread: ['Check on the drawing · X, Y in mm', 'ड्रॉइंग पर जाँचें · X, Y मिमी में'],
  empty: [
    'No wall pairs here. Check the area, layers and scale.',
    'दीवार के जोड़े नहीं मिले। क्षेत्र, परत और पैमाना जाँचें।',
  ],
  invalid: [
    'Check the corners, floor and dimensions. Use whole millimetres for heights.',
    'कोने, मंज़िल और माप जाँचें। ऊँचाई पूरे मिमी में दें।',
  ],
  failed: ['Could not save. Check available storage.', 'सहेज नहीं सके। खाली जगह जाँचें।'],
  FLOOR: [
    'This sheet or floor is already linked. Check the floor number.',
    'यह शीट या मंज़िल पहले से जुड़ी है। मंज़िल जाँचें।',
  ],
  OVERLAP: [
    'This floor starts inside the floor below. Enter the height of the slab top below as the floor height, then review again.',
    'यह मंज़िल नीचे वाली मंज़िल के अंदर आ रही है। फ़र्श की ऊँचाई में नीचे की छत के ऊपर की ऊँचाई लिखें और फिर जाँचें।',
  ],
  CHANGED: [
    'The saved geometry differs. Your saved work has been kept.',
    'सहेजा नक्शा अलग है। पहले का काम सुरक्षित है।',
  ],
  limit: [
    'Drawing too complex. Save only the plan as ASCII DXF.',
    'फ़ाइल बड़ी है। केवल नक्शा ASCII DXF में सहेजें।',
  ],
  ascii: [
    'Save DWG or binary files as ASCII DXF first.',
    'पहले DWG या बाइनरी फ़ाइल को ASCII DXF में सहेजें।',
  ],
  issue: [
    'Check for overlapping openings or a top above the wall.',
    'दरवाज़ों या खिड़कियों का टकराव और ऊँचाई जाँचें।',
  ],
  'shared-region': ['Shared open area', 'साझा खुला भाग'],
  'open-region': ['Unenclosed label', 'नाम के चारों तरफ़ दीवार नहीं'],
  unpaired: ['Unpaired line', 'अकेली रेखा'],
  'door-wall': ['Door position', 'दरवाज़े की जगह'],
  'window-wall': ['Window position', 'खिड़की की जगह'],
  'check-room-links': ['Which rooms does this opening connect?', 'यह किन कमरों को जोड़ता है?'],
  'crosses-area': ['Crosses plan edge', 'क्षेत्र के बाहर'],
  'non-orthogonal': ['Angled line', 'तिरछी रेखा'],
};
export const label = (key: string, lang: SiteLanguage) =>
  words[key as keyof typeof words]?.[lang === 'hi' ? 1 : 0] ?? key;
export function failure(error: unknown, lang: SiteLanguage, save = false) {
  const code = error instanceof Error ? error.message : '';
  if (['FLOOR', 'CHANGED', 'OVERLAP'].includes(code)) return label(code, lang);
  if (code.includes('ASCII') || code === 'CIVIL_DXF_INVALID') return label('ascii', lang);
  if (code === 'CIVIL_DXF_LIMIT') return label('limit', lang);
  if (code === 'CIVIL_DXF_OPENINGS') return label('issue', lang);
  return label(save ? 'failed' : 'invalid', lang);
}
