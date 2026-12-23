import type { SiteLanguage } from './siteStrings.ts';

const words = {
  title: ['Changes or extra work', 'बदलाव या अतिरिक्त काम'],
  agreed: ['Agreed total', 'तय कुल राशि'],
  approvedSum: ['Approved changes', 'मंज़ूर बदलाव'],
  total: ['New contract total', 'नई कुल राशि'],
  budget: ['Your budget (not changed)', 'आपका बजट (नहीं बदला)'],
  proposed: ['Proposed', 'प्रस्तावित'],
  approved: ['Approved', 'मंज़ूर'],
  refused: ['Refused', 'नामंज़ूर'],
  change: ['What changes?', 'क्या बदलना है?'],
  why: ['Why?', 'क्यों?'],
  price: ['Price change (₹, + or −)', 'राशि में बदलाव (₹, + या −)'],
  extraDays: ['Extra days', 'अतिरिक्त दिन'],
  askedBy: ['Requested by', 'किसने कहा'],
  date: ['Request date', 'प्रस्ताव की तारीख'],
  propose: ['Propose change', 'बदलाव का प्रस्ताव दें'],
  decidedBy: ['Decision by', 'निर्णय किसने लिया'],
  decidedOn: ['Decision date', 'निर्णय की तारीख'],
  approve: ['Approve', 'मंज़ूर करें'],
  refuse: ['Refuse', 'नामंज़ूर करें'],
  locked: [
    'To correct an approved change, add another proposal.',
    'मंज़ूर बदलाव में सुधार के लिए नया प्रस्ताव दें।',
  ],
  invalid: [
    'Fill each field. Enter a signed price and 0 or more whole days.',
    'सभी जानकारी भरें। राशि में बढ़त या कटौती और 0 या अधिक पूरे दिन दें।',
  ],
  decision: [
    'Check the name and date. The decision cannot precede the request.',
    'नाम और तारीख जाँचें। निर्णय प्रस्ताव से पहले नहीं हो सकता।',
  ],
  range: [
    'The new budget must fit the project budget range. Check the proposed price.',
    'नई राशि बजट की सीमा से बाहर है। प्रस्ताव की राशि जाँचें।',
  ],
  error: ['Could not save. Check storage and retry.', 'सहेज नहीं सके। जगह जाँचें और फिर कोशिश करें।'],
};
export const extraText = (k: keyof typeof words, lang: SiteLanguage) =>
  words[k][lang === 'hi' ? 1 : 0];
