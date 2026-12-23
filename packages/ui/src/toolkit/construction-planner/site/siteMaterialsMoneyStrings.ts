import type { MaterialMovement, SiteExpense } from '@mangotools/runtime';
import type { BiText } from './siteStrings.ts';

export const MATERIAL_PRESET_LABELS: Record<string, BiText> = {
  cement: { hi: 'सीमेंट', en: 'Cement' },
  steel: { hi: 'सरिया', en: 'Steel' },
  sand: { hi: 'बालू / रेत', en: 'Sand' },
  aggregate: { hi: 'गिट्टी', en: 'Aggregate' },
  bricks: { hi: 'ईंट', en: 'Bricks' },
};

export const MATERIAL_UNIT_LABELS: Record<string, BiText> = {
  bag: { hi: 'बोरी', en: 'bag' },
  bags: { hi: 'बोरी', en: 'bags' },
  kg: { hi: 'किलो', en: 'kg' },
  cft: { hi: 'घन फुट', en: 'cft' },
  nos: { hi: 'नग', en: 'nos' },
  cum: { hi: 'घन मीटर', en: 'm³' },
  ton: { hi: 'टन', en: 'ton' },
};

export const MOVEMENT_KIND_LABELS: Record<MaterialMovement['kind'], BiText> = {
  received: { hi: 'आया (खरीद)', en: 'Received' },
  used: { hi: 'लगा (उपयोग)', en: 'Used' },
  returned: { hi: 'वापस', en: 'Returned' },
  wasted: { hi: 'बर्बाद', en: 'Wasted' },
};

export const EXPENSE_CATEGORY_LABELS: Record<SiteExpense['category'], BiText> = {
  contractor: { hi: 'ठेकेदार भुगतान', en: 'Contractor' },
  professional: { hi: 'इंजीनियर / आर्किटेक्ट', en: 'Engineer / Architect' },
  approval: { hi: 'नक्शा व सरकारी शुल्क', en: 'Approvals & fees' },
  equipment: { hi: 'मशीन व शटरिंग किराया', en: 'Equipment / hire' },
  transport: { hi: 'माल ढुलाई / भाड़ा', en: 'Transport' },
  other: { hi: 'अन्य खर्च', en: 'Other expense' },
};

export const siteMaterialsStrings = {
  materialsTitle: { hi: 'सामान और स्टॉक', en: 'Materials & stock' },
  stockHeading: { hi: 'साइट पर बचा स्टॉक', en: 'Stock in hand' },
  noStockYet: {
    hi: 'अभी कोई सामान दर्ज नहीं हुआ। “सामान आया” दबाकर पहली एंट्री लिखें।',
    en: 'No material entries yet. Press Received to add the first one.',
  },
  inHandLabel: { hi: 'हाथ में बचा', en: 'In hand' },
  receivedLabel: { hi: 'आया', en: 'Received' },
  usedLabel: { hi: 'लगा', en: 'Used' },
  returnedLabel: { hi: 'वापस', en: 'Returned' },
  wastedLabel: { hi: 'बर्बाद', en: 'Wasted' },
  addMaterialHeading: { hi: 'सामान की आवक या खपत लिखें', en: 'Record material movement' },
  kindLabel: { hi: 'प्रकार', en: 'Movement type' },
  materialNameLabel: { hi: 'सामान का नाम', en: 'Material name' },
  materialUnitLabel: { hi: 'इकाई (unit)', en: 'Unit' },
  quantityLabel: { hi: 'मात्रा', en: 'Quantity' },
  dateLabel: { hi: 'तारीख़', en: 'Date' },
  billAmountLabel: { hi: 'कुल बिल रकम ₹ (वैकल्पिक)', en: 'Bill amount ₹ (optional)' },
  paidAmountLabel: { hi: 'अभी कितना दिया ₹', en: 'Paid now ₹' },
  supplierLabel: { hi: 'दुकानदार / सप्लायर (वैकल्पिक)', en: 'Supplier (optional)' },
  stageLinkLabel: { hi: 'किस काम के लिए (वैकल्पिक)', en: 'Link to work stage (optional)' },
  noStageOption: { hi: 'सामान्य / कोई विशेष चरण नहीं', en: 'General / no stage' },
  noteLabel: { hi: 'नोट (वैकल्पिक)', en: 'Note (optional)' },
  saveMaterialBtn: { hi: 'सामान सहेजें', en: 'Save entry' },
  historyHeading: { hi: 'सामान का पूरा ब्यौरा', en: 'Recent material entries' },
  deleteEntryBtn: { hi: 'हटाएँ', en: 'Remove' },
  confirmDeletePrompt: { hi: 'क्या यह एंट्री हटा दें?', en: 'Remove this entry?' },
  confirmYesBtn: { hi: 'हाँ, हटाएँ', en: 'Yes, remove' },
  cancelBtn: { hi: 'रद्द करें', en: 'Cancel' },
  materialNameError: { hi: 'सामान का नाम और इकाई लिखें।', en: 'Enter material name and unit.' },
  qtyError: {
    hi: '0 से बड़ी सही संख्या लिखें (दशमलव के बाद ज़्यादा से ज़्यादा 4 अंक)।',
    en: 'Enter a valid quantity greater than 0.',
  },
  billMoneyError: {
    hi: 'बिल और भुगतान में केवल सही अंक लिखें (जैसे 20400.50)।',
    en: 'Enter valid numbers for bill and paid amounts.',
  },
  reasonLabel: { hi: 'कारण', en: 'Reason' },
  futureDateError: {
    hi: 'यह तारीख़ अभी नहीं आई है। आज या पहले की तारीख़ चुनें।',
    en: 'This date has not come yet. Choose today or an earlier date.',
  },
  overpaidError: {
    hi: 'दिया गया पैसा कुल बिल से ज़्यादा नहीं हो सकता।',
    en: 'Paid amount cannot exceed the total bill amount.',
  },
  paidWithoutBillError: {
    hi: 'भुगतान लिखने के लिए कुल बिल रकम भी लिखें।',
    en: 'Enter total bill amount when recording a paid amount.',
  },
} as const;

export const siteMoneyStrings = {
  moneyTitle: { hi: 'पैसा, खर्च और बजट', en: 'Money, spending & budget' },
  tabSpending: { hi: 'हिसाब व खर्च', en: 'Spending' },
  tabFirstBudget: { hi: 'पहला बजट', en: 'First budget' },
  totalCostLabel: { hi: 'कुल खर्च (लागत)', en: 'Total cost' },
  cashPaidLabel: { hi: 'अब तक दिया', en: 'Paid so far' },
  payableLabel: { hi: 'बकाया (देना बाकी)', en: 'Still to pay' },
  workerAdvanceLabel: { hi: 'मज़दूरों के पास एडवांस', en: 'Advance with workers' },
  workerAdvanceNote: {
    hi: 'एडवांस मज़दूर की आगे की मज़दूरी में कटेगा। यह दुकानदार के बकाया से नहीं घटाया गया है।',
    en: 'The advance comes off that worker’s future wages. It is not taken off what you owe others.',
  },
  budgetLeftLabel: { hi: 'बचा बजट', en: 'Budget remaining' },
  labourSplitLabel: { hi: 'मज़दूरी खर्च', en: 'Labour cost' },
  materialSplitLabel: { hi: 'सामान खर्च', en: 'Material cost' },
  otherSplitLabel: { hi: 'अन्य खर्च', en: 'Other expenses' },
  wageNotExtraNote: {
    hi: 'नोट: मज़दूरों को दिया गया पैसा कमाए गए वेतन का भुगतान है — यह कुल खर्च में अलग से दोबारा नहीं जुड़ता।',
    en: 'Note: Wage payments are cash paid toward earned wages, not an extra cost added on top.',
  },
  addExpenseHeading: { hi: 'अन्य खर्च जोड़ें (ठेका, भाड़ा, फीस)', en: 'Add other expense' },
  categoryLabel: { hi: 'खर्च का प्रकार', en: 'Category' },
  descLabel: { hi: 'विवरण', en: 'Description' },
  amountLabel: { hi: 'कुल रकम ₹', en: 'Amount ₹' },
  saveExpenseBtn: { hi: 'खर्च सहेजें', en: 'Save expense' },
  expenseHistoryHeading: { hi: 'दर्ज अन्य खर्च', en: 'Recorded other expenses' },
  noExpensesYet: { hi: 'अभी कोई अन्य खर्च दर्ज नहीं है।', en: 'No other expenses recorded yet.' },
  expenseDescError: {
    hi: 'विवरण और 0 से बड़ा सही खर्च लिखें।',
    en: 'Enter description and a valid amount greater than 0.',
  },
  exportsHeading: { hi: 'रिपोर्ट और CSV डाउनलोड', en: 'Exports & printable summary' },
  csvAttendanceBtn: { hi: 'हाज़िरी CSV', en: 'Attendance CSV' },
  csvMaterialsBtn: { hi: 'सामान CSV', en: 'Materials CSV' },
  csvExpensesBtn: { hi: 'खर्च CSV', en: 'Expenses CSV' },
  printSummaryBtn: { hi: 'प्रोजेक्ट सारांश प्रिंट / PDF', en: 'Print project summary' },
  homePlanWarning: {
    hi: 'चेतावनी: यह केवल पहली बजट बातचीत के लिए मोटा अनुमान है — दुकान से सामान ऑर्डर करने की मात्रा नहीं है।',
    en: 'First budget talk only; not an order quantity.',
  },
  homePlanAreaPrefix: { hi: 'कुल अनुमानित क्षेत्रफल', en: 'Total built-up area' },
  ratesHeading: {
    hi: 'अपनी बाज़ार दरें लिखें (वैकल्पिक — अनुमानित कीमत देखने के लिए)',
    en: 'Enter your local rates (optional — shows estimated cost range)',
  },
  ratePerUnitSuffix: { hi: 'प्रति', en: 'per' },
  qtyRangeLabel: { hi: 'मात्रा सीमा', en: 'Quantity range' },
  costRangeLabel: { hi: 'आपकी दर से लागत', en: 'Cost at your rate' },
  enterRateHint: {
    hi: 'लागत देखने के लिए ऊपर अपनी दर लिखें',
    en: 'Enter your rate above to see cost range',
  },
  phaseBudgetHeading: { hi: 'चरणवार अनुमानित बजट विभाजन', en: 'Estimated budget split by phase' },
  noBudgetForSplit: {
    hi: 'चरणवार बजट बाँटने के लिए प्रोजेक्ट योजना में कुल बजट जोड़ें।',
    en: 'Add a total budget in your site plan to see the phase split.',
  },
  printSummaryHeading: { hi: 'प्रोजेक्ट लागत और चरण सारांश', en: 'Project cost and stage summary' },
} as const;
