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
  date: ['Payment date', 'भुगतान की तारीख'],
  reason: ['Reason for paying early', 'पहले भुगतान करने का कारण'],
  amountPaid: ['Payment amount (₹)', 'भुगतान राशि (₹)'],
  record: ['Record contractor payment', 'ठेकेदार का भुगतान दर्ज करें'],
  wait: ['Open fault. Consider waiting.', 'कमी खुली है। भुगतान से पहले जाँच लें।'],
  pending: ['Check pending work or checks before payment.', 'भुगतान से पहले अधूरा काम और जाँच देख लें।'],
  invalid: [
    'Enter a name, a positive amount and at least one site stage.',
    'नाम, धनराशि और कम से कम एक चरण भरें।',
  ],
  money: [
    'Enter the payment date and a positive amount within the remaining balance.',
    'तारीख और बकाया राशि तक ही भुगतान भरें।',
  ],
  remove: ['Remove this stage', 'यह चरण हटाएँ'],
  removeAsk: [
    'Remove this agreed stage? To correct it, remove it and add it again.',
    'यह तय चरण हटाएँ? सुधारना हो तो हटाकर दोबारा जोड़ें।',
  ],
  saveError: ['Could not save. Check storage and retry.', 'सहेज नहीं सके। जगह जाँचकर फिर कोशिश करें।'],
};
export const contractText = (k: string, lang: SiteLanguage) =>
  terms[k as keyof typeof terms][lang === 'hi' ? 1 : 0];
