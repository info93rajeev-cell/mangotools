import type { PaidVia } from '@mangotools/runtime';
import type { BiText } from './siteStrings.ts';

export const PAID_VIA: Record<PaidVia, BiText> = {
  cash: { hi: 'नकद', en: 'Cash' },
  upi: { hi: 'UPI', en: 'UPI' },
  bank: { hi: 'बैंक', en: 'Bank transfer' },
  cheque: { hi: 'चेक', en: 'Cheque' },
};

export const paymentStrings = {
  payShop: { hi: 'पूरी दुकान को दें', en: 'Pay this shop' },
  billLeft: { hi: 'इस बिल में बाकी', en: 'Left on this bill' },
  shopTotal: { hi: 'दुकान का कुल', en: 'shop total' },
  paidToday: { hi: 'आज दिया', en: 'Paid today' },
  payRest: { hi: 'बाकी चुकाएँ', en: 'Pay balance' },
  left: { hi: 'बाकी', en: 'Left' },
  date: { hi: 'भुगतान की तारीख़', en: 'Payment date' },
  amount: { hi: 'कितना दिया ₹', en: 'Amount paid ₹' },
  via: { hi: 'कैसे दिया', en: 'Paid by' },
  receivedBy: { hi: 'किसने लिया (वैकल्पिक)', en: 'Received by (optional)' },
  reference: { hi: 'UPI / रसीद नंबर (वैकल्पिक)', en: 'UPI / receipt number (optional)' },
  reason: { hi: 'पहले भुगतान करने का कारण', en: 'Reason for paying early' },
  save: { hi: 'भुगतान सहेजें', en: 'Save payment' },
  given: { hi: 'दिया गया पैसा', en: 'Payments made' },
  firstPaid: { hi: 'बिल के दिन', en: 'on the bill date' },
  removePayment: { hi: 'यह भुगतान हटाएँ', en: 'Remove this payment' },
  badAmount: {
    hi: 'सही रकम लिखें, जैसे 10000 या 10,000।',
    en: 'Enter a valid amount, such as 10000 or 10,000.',
  },
  tooMuch: { hi: 'बाकी रकम से ज़्यादा नहीं दे सकते। बाकी है', en: 'This is more than what is left:' },
  beforeBill: {
    hi: 'भुगतान की तारीख़ बिल से पहले की नहीं हो सकती।',
    en: 'The payment date cannot be before the bill date.',
  },
  needReason: {
    hi: 'काम पूरा होने से पहले पैसा दे रहे हैं। कारण लिखें।',
    en: 'You are paying before the work is finished. Write the reason.',
  },
  saveFailed: {
    hi: 'सहेज नहीं सके। फिर कोशिश करें।',
    en: 'Could not save. Try again.',
  },
  confirmRemove: { hi: 'क्या यह भुगतान हटा दें?', en: 'Remove this payment?' },
  paidFull: { hi: 'पूरा दिया', en: 'Paid in full' },
  paidPart: { hi: 'कुछ दिया', en: 'Part paid' },
  paidNone: { hi: 'उधार', en: 'On credit' },
  paidQuestion: { hi: 'पैसा दे दिया?', en: 'Is it paid?' },
  contractorDue: { hi: 'इसमें ठेकेदार का', en: 'Of this, to the contractor' },
  contractorLater: {
    hi: 'ठेकेदार को आगे देना है (अभी नहीं)',
    en: 'For the contractor later (not due yet)',
  },
  afterPromises: {
    hi: 'ठेकेदार को सब देने के बाद बजट बचेगा',
    en: 'Budget left after paying the contractor in full',
  },
  missingBill: {
    hi: 'सामान की एंट्री में बिल की रकम नहीं है, इसलिए कुल खर्च कम दिख रहा है।',
    en: 'material entries have no bill amount, so the total cost is too low.',
  },
  statement: { hi: 'ठेकेदार का हिसाब प्रिंट करें', en: 'Print contractor statement' },
  statementTitle: { hi: 'ठेकेदार का हिसाब', en: 'Contractor statement' },
  paymentsCsv: { hi: 'भुगतान CSV', en: 'Payments CSV' },
  signOwner: { hi: 'घर के मालिक के हस्ताक्षर', en: 'Home owner’s signature' },
  signContractor: { hi: 'ठेकेदार के हस्ताक्षर', en: 'Contractor’s signature' },
  overBudget: { hi: 'खर्च बजट से ज़्यादा हो गया', en: 'Spending is over the budget' },
  overBudgetBy: { hi: 'बजट से ज़्यादा:', en: 'Over the budget by' },
  openMoney: { hi: 'हिसाब देखें', en: 'Open money' },
} as const satisfies Record<string, BiText>;
