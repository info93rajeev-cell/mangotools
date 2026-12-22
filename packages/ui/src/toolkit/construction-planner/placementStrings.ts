import type { SiteLanguage } from './site/siteStrings.ts';

const labels = {
  choose: ['Levels to place on this sheet', 'इस शीट से इन मंज़िलों पर रखें'],
  defaults: ['Project heights (mm)', 'प्रोजेक्ट की ऊँचाइयाँ (मिमी)'],
  plinthMm: ['Plinth above ground', 'ज़मीन से प्लिंथ की ऊँचाई'],
  typicalMm: ['Typical storey height', 'सामान्य मंज़िल की ऊँचाई'],
  depthMm: ['Foundation depth below ground', 'ज़मीन से नींव की गहराई'],
  reset: ['Use calculated heights', 'गणना की ऊँचाइयाँ लें'],
  hint: [
    'Model zero is plinth. Changes apply only to the positions you confirm. Recheck other sheets if the heights change.',
    'मॉडल में प्लिंथ शून्य है। केवल पुष्टि किए स्थान बदलेंगे। ऊँचाई बदलने पर बाकी शीटें फिर जाँचें।',
  ],
  start: ['Place in 3D', '3D में रखें'],
  read: ['Read grid', 'ग्रिड पढ़ें'],
  level: ['Level', 'मंज़िल'],
  foundation: ['Foundation', 'नींव'],
  help: [
    'Use the same grid origin on each sheet. Save the columns before placing beams. All distances are in mm.',
    'हर शीट पर ग्रिड की शुरुआत एक ही रखें। बीम से पहले कॉलम सहेजें। सभी माप mm में हैं।',
  ],
  distances: ['Written spacing', 'लिखी हुई दूरी'],
  floorTopMm: ['Floor top above plinth', 'प्लिंथ से फ़र्श की ऊँचाई'],
  storeyHeightMm: ['Storey height', 'मंज़िल की ऊँचाई'],
  beamTopMm: ['Beam top above plinth', 'प्लिंथ से बीम के ऊपर तक'],
  foundationDepthMm: ['Plinth to footing underside', 'प्लिंथ से फुटिंग के नीचे तक'],
  review: ['Check grid and heights', 'ग्रिड और ऊँचाई जाँचें'],
  save: ['Confirm and save positions', 'पुष्टि करके स्थान सहेजें'],
  confirm: [
    'I checked the grid, heights and differences. Replace positions for the listed parts only.',
    'मैंने ग्रिड, ऊँचाई और अंतर जाँच लिए हैं। केवल दिखाए गए हिस्सों के स्थान बदलें।',
  ],
  saved: ['Positions saved. Open the model to review.', 'स्थान सहेजे गए। मॉडल में जाँचें।'],
  failed: [
    'Check the measurements or reopen this sheet and try again.',
    'माप जाँचें या शीट दोबारा खोलें।',
  ],
  labels: [
    'Grid labels are missing or unclear. Check the text PDF.',
    'ग्रिड के नाम स्पष्ट नहीं हैं। टेक्स्ट PDF जाँचें।',
  ],
  spacing: ['Enter the written spacing.', 'लिखी हुई दूरी भरें।'],
  ambiguous: ['Conflicting distances. Enter the checked spacing.', 'अलग माप मिले। सही दूरी भरें।'],
  scale: ['Page scale differs. Check this line.', 'पैमाना मेल नहीं खाता। लाइन जाँचें।'],
  overall: ['The total differs from the written overall size.', 'योग और लिखी कुल दूरी अलग हैं।'],
  correction: ['Check the correction.', 'बदला माप जाँचें।'],
  placed: ['Ready to place', 'रखने के लिए तैयार'],
  skipped: ['Left unchanged', 'बदले नहीं गए'],
  clash: ['Schedule and clear distance differ', 'शेड्यूल और खाली दूरी अलग हैं'],
  'not-confirmed': ['Confirm the part first.', 'पहले हिस्सा स्वीकार करें।'],
  unsupported: ['This kind is not supported yet.', 'यह प्रकार अभी उपलब्ध नहीं है।'],
  grid: ['Confirm the grid first.', 'पहले ग्रिड जाँचें।'],
  'page-box': ['Check the marked position.', 'निशान जाँचें।'],
  member: [
    'Save a member with this mark in Concrete & Rebar.',
    'कंक्रीट और सरिया में इसी नाम का हिस्सा सहेजें।',
  ],
  'duplicate-mark': ['More than one member has this mark.', 'एक नाम से कई हिस्से मिले।'],
  heights: ['Check the heights from the drawing.', 'ड्रॉइंग से ऊँचाई जाँचें।'],
  depth: ['Enter the depth below plinth.', 'प्लिंथ से गहराई भरें।'],
  sizes: ['Check member sizes.', 'हिस्से के माप जाँचें।'],
  crossing: ['No clear grid crossing.', 'ग्रिड का चौराहा स्पष्ट नहीं है।'],
  'beam-line': ['Check the beam line.', 'बीम की लाइन जाँचें।'],
  bay: ['Check the slab bay.', 'स्लैब का स्थान जाँचें।'],
  columns: ['Place one column at each end on this level.', 'इसी मंज़िल पर दोनों सिरों के कॉलम रखें।'],
  'outside-range': ['Check the model limits.', 'मॉडल की सीमा जाँचें।'],
} as const;
export function placementText(key: string, lang: SiteLanguage) {
  const text = Object.hasOwn(labels, key) ? labels[key as keyof typeof labels] : labels.failed;
  return text[lang === 'hi' ? 1 : 0];
}
