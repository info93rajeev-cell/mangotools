import type { SiteLanguage } from './siteStrings.ts';

const terms = {
  title: ['Contractor stage payments', 'ठेकेदार का चरणवार भुगतान'],
  name: ['Agreed stage name', 'तय चरण का नाम'],
  amount: ['Agreed amount (₹)', 'तय राशि (₹)'],
  link: ['Which site stages must be complete?', 'साइट के कौन से चरण पूरे होने चाहिए?'],
  parts: ['Linked parts (optional)', 'जुड़े हिस्से (वैकल्पिक)'],
  add: ['Add agreed stage', 'तय चरण जोड़ें'],
  empty: ['Set up the site stages first.', 'पहले साइट के चरण बनाएँ।'],
  'not due': ['Not due', 'अभी देय नहीं'],
  due: ['Due', 'देय'],
  'part paid': ['Part paid', 'कुछ भुगतान हुआ'],
  paid: ['Paid', 'पूरा भुगतान हुआ'],
  left: ['Remaining', 'बाकी'],
  paidSum: ['Paid so far', 'अब तक दिया'],
  record: ['Record contractor payment', 'ठेकेदार का भुगतान दर्ज करें'],
  wait: ['Open fault. Consider waiting.', 'कमी खुली है। भुगतान से पहले जाँच लें।'],
  pending: ['Check pending work or checks before payment.', 'भुगतान से पहले अधूरा काम और जाँच देख लें।'],
  noName: ['Enter a name for this stage.', 'इस चरण का नाम लिखें।'],
  badAmount: [
    'Enter a valid amount, such as 250000 or 2,50,000.',
    'सही राशि लिखें, जैसे 250000 या 2,50,000।',
  ],
  noStage: [
    'Tick at least one site stage that must be complete.',
    'साइट का कम से कम एक चरण चुनें जो पूरा होना चाहिए।',
  ],
  partsOpen: [
    'parts of this work are not done in the 3D record. Check on site before paying.',
    'हिस्से 3D में अभी पूरे नहीं हैं। भुगतान से पहले साइट पर देख लें।',
  ],
  cut: ['Approved price cuts', 'मंज़ूर कटौती'],
  leftInAll: ['Left to pay in all', 'कुल मिलाकर बाकी'],
  overpaid: ['Paid more than the new total by', 'नई कुल राशि से ज़्यादा दिया'],
  remove: ['Remove this stage', 'यह चरण हटाएँ'],
  removeAsk: [
    'Remove this agreed stage? To correct it, remove it and add it again.',
    'यह तय चरण हटाएँ? सुधारना हो तो हटाकर दोबारा जोड़ें।',
  ],
  saveError: ['Could not save. Check storage and retry.', 'सहेज नहीं सके। जगह जाँचकर फिर कोशिश करें।'],
};
export const contractText = (k: string, lang: SiteLanguage) =>
  terms[k as keyof typeof terms][lang === 'hi' ? 1 : 0];
