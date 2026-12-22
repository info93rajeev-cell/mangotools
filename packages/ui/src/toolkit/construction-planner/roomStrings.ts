import type { SiteLanguage } from './site/siteStrings.ts';

const labels: Record<string, [string, string]> = {
  title: ['Rooms, walls and openings', 'कमरे, दीवारें और दरवाज़े-खिड़कियाँ'],
  help: [
    'Check the grid and printed sizes in mm. Enter the wall thickness from a written source. Confirm each room you want to save.',
    'ग्रिड और छपे माप मिमी में जाँचें। दीवार की मोटाई लिखित स्रोत से भरें। हर चुने कमरे की पुष्टि करें।',
  ],
  read: ['Read room labels', 'कमरों के नाम पढ़ें'],
  level: ['Floor', 'मंज़िल'],
  base: ['Floor above plinth (mm)', 'प्लिंथ से फ़र्श (मिमी)'],
  height: ['Storey height (mm)', 'मंज़िल की ऊँचाई (मिमी)'],
  thickness: ['Wall thickness (mm)', 'दीवार की मोटाई (मिमी)'],
  bay: ['Grid origin X, Y', 'ग्रिड आरंभ X, Y'],
  review: ['Check rooms and walls', 'कमरे और दीवारें जाँचें'],
  save: ['Save confirmed rooms', 'पुष्ट कमरे सहेजें'],
  saved: ['Saved. Choose a room in 3D progress.', 'सहेजा गया। 3D प्रगति में कमरा चुनें।'],
  failed: [
    'Check the grid, measurements, selected rooms and opening locations. Existing room sizes and recorded work are protected.',
    'ग्रिड, माप, चुने कमरे और दरवाज़े-खिड़कियों के स्थान जाँचें। पुराने कमरे के माप और दर्ज काम सुरक्षित हैं।',
  ],
  empty: ['No printed room sizes matched the grid.', 'ग्रिड से मेल खाते कमरों के छपे माप नहीं मिले।'],
  size: ['Printed size conflicts with the bay or thickness', 'छपा माप ग्रिड या मोटाई से मेल नहीं खाता'],
  ambiguous: ['Multiple labels or sizes in this bay', 'इस खाने में एक से अधिक नाम या माप हैं'],
  details: ['Enter missing dimensions', 'बाकी माप भरें'],
  openings: ['Door and window schedule', 'दरवाज़े और खिड़कियों की तालिका'],
  note: [
    'Choose a wall only when the location is known. Offset runs from its lower X or Y grid coordinate. Sill is above the floor. Unassigned openings stay out of the model.',
    'स्थान पता हो तभी दीवार चुनें। दूरी दीवार के छोटे X या Y ग्रिड मान से है। सिल की ऊँचाई फ़र्श से है। बिना जगह चुने दरवाज़े और खिड़कियाँ नहीं जुड़ेंगे।',
  ],
  wall: ['Wall', 'दीवार'],
  skip: ['Leave unplaced', 'अभी न रखें'],
  offset: ['Offset (mm)', 'आरंभ से दूरी (मिमी)'],
  sill: ['Sill (mm)', 'सिल (मिमी)'],
  parts: ['Assign parts without a position', 'बिना स्थान वाले हिस्से कमरे से जोड़ें'],
  room: ['Room', 'कमरा'],
  summary: ['Confirmed rooms · walls · openings', 'पुष्ट कमरे · दीवारें · दरवाज़े-खिड़कियाँ'],
  savedBefore: ['Already saved', 'पहले से सहेजा है'],
};
export function roomText(k: string, lang: SiteLanguage) {
  return labels[k]?.[lang === 'hi' ? 1 : 0] ?? k;
}
