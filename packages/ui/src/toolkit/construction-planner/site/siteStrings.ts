export type SiteLanguage = 'hi' | 'en';
export { siteLabourStrings } from './siteLabourStrings.ts';
export { siteStageStrings } from './siteStageStrings.ts';

export interface BiText {
  readonly hi: string;
  readonly en: string;
}

const SITE_LANG_KEY = 'construction-site-lang';

export function pickText(text: BiText, lang: SiteLanguage): string {
  return text[lang];
}

export function readSiteLanguage(): SiteLanguage {
  try {
    return localStorage.getItem(SITE_LANG_KEY) === 'en' ? 'en' : 'hi';
  } catch {
    return 'hi';
  }
}

export function writeSiteLanguage(lang: SiteLanguage): void {
  try {
    localStorage.setItem(SITE_LANG_KEY, lang);
  } catch {
    /* Optional preference only. */
  }
}

export const siteStrings = {
  langToggleLabel: { hi: 'भाषा चुनें', en: 'Choose language' },
  langHindi: { hi: 'हिंदी', en: 'हिंदी' },
  langEnglish: { hi: 'English', en: 'English' },
  roleLabel: { hi: 'भूमिका', en: 'Role' },
  ownerBadge: { hi: 'घर मालिक व्यू', en: 'Homeowner view' },
  engineerBadge: { hi: 'इंजीनियर व्यू', en: 'Engineer view' },
  switchToOwner: { hi: 'घर मालिक व्यू में देखें', en: 'Switch to Homeowner' },
  switchToEngineer: { hi: 'इंजीनियर व्यू खोलें', en: 'Switch to Engineer' },
  whoAreYou: { hi: 'आप कौन हैं?', en: 'Who are you?' },
  roleIntro: {
    hi: 'चुनें कि आप यह काम कैसे चलाना चाहते हैं। बाद में भूमिका कभी भी बदली जा सकती है।',
    en: 'Pick how you want to manage this site. You can switch roles anytime.',
  },
  ownerChoiceTitle: { hi: 'घर मालिक', en: 'Homeowner' },
  ownerChoiceDesc: {
    hi: 'आसान भाषा में आज का काम, चरणों की योजना, मज़दूर, सामान और खर्च देखें।',
    en: 'Plain-language guide for today’s task, stages, labour, materials and spending.',
  },
  ownerChoiceCta: { hi: 'घर का प्लान शुरू करें', en: 'Start my house plan' },
  engineerChoiceTitle: { hi: 'इंजीनियर / ठेकेदार', en: 'Engineer / Contractor' },
  engineerChoiceDesc: {
    hi: 'स्ट्रक्चरल ड्रॉइंग (Structural Drawings), कंक्रीट व सरिया गणना, सरिये की सूची (BBS), प्रोजेक्ट सेटअप और साइट रिकॉर्ड चलाएँ।',
    en: 'Use Structural Drawings, Project Setup, concrete & rebar, BBS, revisions and full site records.',
  },
  engineerChoiceCta: { hi: 'इंजीनियर के रूप में खोलें', en: 'Open as engineer' },
  openSavedBackupCta: { hi: 'पुरानी बैकअप फ़ाइल खोलें (.json)', en: 'Open saved backup (.json)' },
  wizardTitle: { hi: 'नया घर प्लान बनाएँ', en: 'Set up your house plan' },
  stepPrefix: { hi: 'कदम', en: 'Step' },
  ofWord: { hi: 'में से', en: 'of' },
  backBtn: { hi: 'पीछे जाएँ', en: 'Back' },
  nextBtn: { hi: 'आगे बढ़ें', en: 'Next' },
  skipBtn: { hi: 'अभी छोड़ें', en: 'Skip for now' },
  finishSetupBtn: { hi: 'योजना बनाएँ और आज खोलें', en: 'Create stages & open Home' },
  skipDrawingsDiscardBtn: {
    hi: 'छोड़ें (चुनी फ़ाइलें नहीं रखी जाएँगी)',
    en: 'Skip (selected files will not be kept)',
  },
  cancelWizardBtn: { hi: 'रद्द करें', en: 'Cancel' },
  step1Label: { hi: 'प्रोजेक्ट का नाम क्या रखें?', en: 'What should we call your project?' },
  step1Help: {
    hi: 'जैसे: राम नगर वाला घर या प्लॉट नंबर 12',
    en: 'For example: Ram Nagar House or Plot 12',
  },
  step1Placeholder: { hi: 'जैसे: हमारा नया घर', en: 'e.g. Our New House' },
  step1Error: {
    hi: 'आगे बढ़ने के लिए प्रोजेक्ट का नाम लिखें।',
    en: 'Enter a project name to continue.',
  },
  step2Label: {
    hi: 'हर मंज़िल का बना क्षेत्रफल कितना है? (वर्ग फुट / sq ft)',
    en: 'Built-up area per floor (sq ft)',
  },
  step2Help: {
    hi: 'अगर क्षेत्रफल गज़ या वर्ग मीटर में पता है, तो ऊपर यूनिट चुनें। हम अपने आप वर्ग फुट में बदल देंगे। लंबाई-चौड़ाई भी लिख सकते हैं, जैसे 30x40।',
    en: 'If you know the area in Gaj or sq m, choose that unit above to convert automatically to sq ft. You can also type length and width, such as 30x40.',
  },
  unitSqft: { hi: 'वर्ग फुट (sq ft)', en: 'sq ft' },
  step2LabelGaj: {
    hi: 'हर मंज़िल का बना क्षेत्रफल कितना है? (गज़ / sq yd)',
    en: 'Built-up area per floor (sq yd / Gaj)',
  },
  step2LabelSqm: {
    hi: 'हर मंज़िल का बना क्षेत्रफल कितना है? (वर्ग मीटर / sq m)',
    en: 'Built-up area per floor (sq m)',
  },
  unitGaj: { hi: 'गज़ (sq yd)', en: 'Gaj (sq yd)' },
  unitSqm: { hi: 'वर्ग मीटर (sq m)', en: 'sq m' },
  areaEquivalentPrefix: { hi: 'बराबर मान:', en: 'Equivalent:' },
  step2Error: {
    hi: '0 से बड़ा नंबर लिखें, जैसे 1000 या 30x40।',
    en: 'Enter a number greater than 0, such as 1000 or 30x40.',
  },
  step3Label: { hi: 'कुल कितनी मंज़िल बनानी हैं?', en: 'How many storeys are you building?' },
  step3Help: {
    hi: 'G का मतलब सिर्फ़ भूतल, G+1 का मतलब भूतल और पहली मंज़िल।',
    en: 'G means Ground floor only, G+1 means Ground plus 1 upper floor.',
  },
  otherStoreysLabel: { hi: 'या 5 मंज़िल से ज़्यादा चुनें', en: 'Or choose above G+4' },
  groundOnlySuffix: { hi: '(सिर्फ़ भूतल)', en: '(Ground only)' },
  floorsWord: { hi: 'मंज़िल', en: 'storeys' },
  step4Label: { hi: 'काम किस तारीख़ से शुरू होगा?', en: 'When does construction start?' },
  step4Help: {
    hi: 'इसी तारीख़ से आगे के कामों की अनुमानित तारीख़ें दिखेंगी।',
    en: 'Stage dates in your plan are counted from this start date.',
  },
  step4Error: { hi: 'सही कैलेंडर तारीख़ चुनें।', en: 'Choose a valid calendar date.' },
  step5Label: {
    hi: 'कुल अनुमानित बजट क्या है? (चाहें तो छोड़ दें)',
    en: 'What is your total budget? (Optional)',
  },
  step5Help: {
    hi: 'आप इसे खाली छोड़ सकते हैं या बाद में कभी भी जोड़ सकते हैं।',
    en: 'You can skip this now and add or change it later.',
  },
  step5Error: {
    hi: 'बजट में सिर्फ़ अंक लिखें, जैसे 2500000 (दशमलव के बाद ज़्यादा से ज़्यादा 2 अंक)।',
    en: 'Enter numbers only for budget, such as 2500000 (up to 2 decimal places).',
  },
  step6Label: {
    hi: 'क्या आपके पास घर की ड्रॉइंग या नक्शा है? (चाहें तो छोड़ दें)',
    en: 'Do you have house drawings or plans? (Optional)',
  },
  step6PrivacyNote: {
    hi: 'फ़ाइलें आपके डिवाइस पर ही रहती हैं। हम ड्रॉइंग अपने आप नहीं पढ़ते। आप इन्हें संदर्भ के लिए साथ रख सकते हैं।',
    en: 'Files stay on your device. Drawings are not read automatically. Keep them beside your plan.',
  },
  chooseFilesLabel: {
    hi: 'ASCII DXF (8 MB), PDF या फ़ोटो (15 MB) चुनें',
    en: 'Choose ASCII DXF (8 MB), PDF or image files (15 MB each)',
  },
  selectedFilesCount: { hi: 'चुनी हुई फ़ाइलें:', en: 'Selected files:' },
  navLabel: { hi: 'साइट नेविगेशन', en: 'Site navigation' },
  tabToday: { hi: 'आज', en: 'Today' },
  tabWork: { hi: 'काम', en: 'Work' },
  tabLabour: { hi: 'मज़दूर', en: 'Labour' },
  tabMaterials: { hi: 'सामान', en: 'Materials' },
  tabMoney: { hi: 'पैसा', en: 'Money' },
  tabSiteDrawings: { hi: 'ड्रॉइंग', en: 'Drawings' },
  tab3dModel: { hi: '3D प्रगति', en: '3D progress' },
  tabMore: { hi: 'और', en: 'More' },
  moreMenuTitle: { hi: 'अन्य विभाग', en: 'More sections' },
  engineerTabsTitle: { hi: 'इंजीनियर टूल', en: 'Engineer tools' },
  currentStageTitle: { hi: 'अभी का काम', en: 'Current stage' },
  allStagesDoneTitle: { hi: 'सभी चरण पूरे हो चुके हैं', en: 'All stages are completed' },
  noPlanYetTitle: { hi: 'साइट योजना अभी शुरू नहीं हुई', en: 'Site plan is not set up yet' },
  noPlanYetBody: {
    hi: 'अपनी मंज़िल, क्षेत्रफल और शुरू करने की तारीख़ भरकर चरणों की योजना बनाएँ। आपकी पुरानी ड्रॉइंग और सरिये की सूची पहले की तरह बनी रहेगी।',
    en: 'Enter storeys, area and start date to create site stages. Your existing drawings and bar schedules stay intact.',
  },
  setupPlanBtn: { hi: 'साइट योजना शुरू करें', en: 'Set up site plan' },
  holdStageWarning: {
    hi: 'रुकिए। आगे बढ़ने से पहले इंजीनियर से जाँच कराएँ',
    en: 'Hold point — get site engineer inspection before moving ahead',
  },
  holdStageWarningEngineer: {
    hi: 'होल्ड पॉइंट: अगले काम से पहले जाँच करके दस्तख़त करें',
    en: 'Hold point: inspect and sign before the next work',
  },
  fastestEstimateLabel: {
    hi: 'बिना रुकावट का सबसे तेज़ अनुमान',
    en: 'Fastest estimate with no delays',
  },
  openStageAction: { hi: 'इस चरण के काम खोलें', en: 'Open this stage' },
  todayOverviewTitle: { hi: 'आज की स्थिति', en: 'Today’s snapshot' },
  attendanceRowTitle: { hi: 'आज की हाज़िरी', en: 'Today’s attendance' },
  noWorkersNote: { hi: 'कोई मज़दूर नहीं जुड़ा — मज़दूर में जोड़ें', en: 'No workers yet — add in Labour' },
  attendanceMarkedSuffix: { hi: 'मज़दूरों की हाज़िरी दर्ज', en: 'workers marked today' },
  budgetRowTitle: { hi: 'पैसा और बजट', en: 'Money and budget' },
  totalSpentWord: { hi: 'कुल खर्च', en: 'Total cost' },
  spentWord: { hi: 'खर्च', en: 'Spent' },
  budgetWord: { hi: 'बजट', en: 'Budget' },
  noBudgetNote: { hi: 'बजट नहीं लिखा गया', en: 'No budget entered' },
  stockRowTitle: { hi: 'सामान और स्टॉक', en: 'Materials and stock' },
  stockAllOk: { hi: 'सामान की कोई कमी दर्ज नहीं', en: 'No stock shortage recorded' },
  stockAlertTitle: { hi: 'स्टॉक कम या ख़त्म है', en: 'Low or negative stock' },
  lateAlertTitle: { hi: 'देरी से चल रहे काम', en: 'Late stages' },
  daysLateWord: { hi: 'दिन देरी', en: 'days late' },
  openWorkLink: { hi: 'काम देखें', en: 'View work' },
  openMaterialsLink: { hi: 'सामान देखें', en: 'View materials' },
  browserSaveTitle: { hi: 'डेटा संग्रह', en: 'Local storage' },
  browserSaveBody: {
    hi: 'आपका पूरा डेटा इसी ब्राउज़र में सेव रहता है। कोई डेटा बाहर नहीं भेजा जाता।',
    en: 'All your data stays saved in this browser. Nothing is sent to any server.',
  },
  backupOverdueTitle: { hi: '7 दिन से बैकअप नहीं लिया गया', en: 'No backup in the last 7 days' },
  backupOverdueBody: {
    hi: 'फ़ोन या ब्राउज़र बदलने पर डेटा बचाने के लिए अभी बैकअप फ़ाइल डाउनलोड कर लें।',
    en: 'Download a backup file now so your project stays safe if you switch devices or clear browser data.',
  },
  backupNowBtn: { hi: 'बैकअप डाउनलोड करें', en: 'Download backup' },
  safetyNotice: {
    hi: 'यह योजना का अनुमान है। ढाँचे से जुड़ा हर फ़ैसला अपने साइट इंजीनियर से जाँचें।',
    en: 'This is a planning estimate. Check every structural decision with your site engineer.',
  },
  sectionNextStepNote: {
    hi: 'यह भाग अगले अपडेट में पूरा खुलेगा। अभी आप आज स्क्रीन और ड्रॉइंग का उपयोग कर सकते हैं।',
    en: 'Full tracking for this section is arriving in the next step. Use Today and Drawings right now.',
  },
  backToTodayBtn: { hi: 'आज पर वापस जाएँ', en: 'Back to Today' },
  allStagesDoneBody: {
    hi: 'गृह प्रवेश तक के सभी चरण पूरे हो गए हैं। आप रिकॉर्ड और बैकअप डाउनलोड कर सकते हैं।',
    en: 'All stages through handover are marked done. Keep a backup of your records.',
  },
  startDateLabel: { hi: 'शुरू तारीख़', en: 'Start date' },
  plannedWindowLabel: { hi: 'अनुमानित समय', en: 'Planned window' },
  totalDaysLabel: { hi: 'पूरा घर (कुल दिन)', en: 'Whole house total' },
  stageDaysLabel: { hi: 'इस चरण के दिन', en: 'This stage' },
  daysWord: { hi: 'दिन', en: 'days' },
  glossaryTitle: { hi: 'शब्दों का आसान मतलब', en: 'Quick guide to terms' },
  glossaryRccb: {
    hi: 'RCCB: करंट लीक होते ही बिजली काटने वाला स्विच। झटके से बचाता है।',
    en: 'RCCB: a switch that cuts the power when current leaks. It protects you from shock.',
  },
  glossaryMcb: {
    hi: 'MCB: ज़्यादा लोड या शॉर्ट होने पर बंद होने वाला स्विच। तार को जलने से बचाता है।',
    en: 'MCB: a switch that trips on overload or a short circuit. It protects the wire.',
  },
  glossaryEarthing: {
    hi: 'अर्थिंग: ख़राबी का करंट ज़मीन में ले जाने वाला तार।',
    en: 'Earthing: a wire that takes fault current into the ground.',
  },
  glossaryTrap: {
    hi: 'ट्रैप: पाइप का मुड़ा हिस्सा जिसमें पानी रुककर बदबू रोकता है।',
    en: 'Trap: the bend in a pipe that holds water and stops smell.',
  },
  glossaryVent: {
    hi: 'हवा का पाइप: छत के ऊपर तक जाने वाला पाइप, जिससे ट्रैप का पानी नहीं खिंचता।',
    en: 'Air pipe (vent): a pipe above the roof that keeps water in the traps.',
  },
  glossaryChamber: {
    hi: 'चैंबर: ढक्कन वाला गड्ढा जहाँ से सीवर साफ़ होता है।',
    en: 'Chamber: a covered pit for cleaning the sewer.',
  },
  glossarySunken: {
    hi: 'नीची छत: बाथरूम की थोड़ी नीचे ढली छत, जिसमें निकासी पाइप जाते हैं।',
    en: 'Sunken slab: a lowered bathroom slab that holds the drain pipes.',
  },
  glossaryPcc: {
    hi: 'PCC: नींव के नीचे बिना सरिये की पतली कंक्रीट, ताकि ऊपर का काम साफ़ और बराबर रहे।',
    en: 'PCC: a thin layer of concrete without steel under the foundation.',
  },
  glossaryFooting: {
    hi: 'फुटिंग: कॉलम के नीचे का चौड़ा पैर, जो घर का वज़न ज़मीन पर फैलाता है।',
    en: 'Footing: the wide foot under a column that spreads the weight on the ground.',
  },
  glossaryPlinth: {
    hi: 'प्लिंथ: ज़मीन से घर के फ़र्श तक का उठा हुआ हिस्सा।',
    en: 'Plinth: the raised part between the ground and the house floor.',
  },
  glossaryShuttering: {
    hi: 'शटरिंग: गीली कंक्रीट को रोकने वाला लकड़ी या लोहे का ढाँचा।',
    en: 'Shuttering: Temporary mould that holds wet concrete.',
  },
  glossaryHold: {
    hi: 'रोक बिंदु: यहाँ काम रोककर इंजीनियर की जाँच ज़रूरी है, फिर आगे बढ़ें।',
    en: 'Hold point: stop here until the engineer has checked the work.',
  },
  glossaryWait: {
    hi: 'प्रतीक्षा: कंक्रीट मज़बूत होने तक रुकने के ज़रूरी दिन।',
    en: 'Wait: Required curing/strength days before next step.',
  },
  menuBtn: { hi: 'मेनू', en: 'Menu' },
  savedShort: { hi: 'सेव', en: 'Saved' },
  switchProjectLabel: { hi: 'प्रोजेक्ट चुनें', en: 'Switch project' },
  newProjectLabel: { hi: 'नया प्रोजेक्ट', en: 'New project' },
  editPlanLabel: { hi: 'योजना बदलें', en: 'Edit plan' },
  sampleProjectLabel: { hi: 'उदाहरण प्रोजेक्ट', en: 'Sample Project' },
  printLabel: { hi: 'प्रिंट / PDF', en: 'Print / Save PDF' },
  backupLabel: { hi: 'बैकअप / वापस लाएँ', en: 'Backup / Restore' },
  floorShrinkBlockedError: {
    hi: 'ऊपरी मंज़िल कम नहीं की जा सकती क्योंकि इन चरणों में रिकॉर्ड दर्ज हैं',
    en: 'Cannot reduce storeys because removed floor stages have saved records',
  },
  scheduleLoadError: {
    hi: 'शेड्यूल की गणना नहीं हो सकी। कृपया चरणों की तारीख़ें और दिन जाँचें।',
    en: 'Could not calculate the site schedule. Check stage dates and days.',
  },
  ledgerLoadError: {
    hi: 'मज़दूर और खर्च का हिसाब नहीं खुल सका। कृपया दर्ज रकम और तारीख़ें जाँचें।',
    en: 'Could not calculate labour and cost totals. Check entered amounts and dates.',
  },
  actualBeforeStartError: {
    hi: 'चरण की तारीख़ योजना शुरू होने की तारीख़ से पहले है — कृपया प्रोजेक्ट या चरण की शुरू तारीख़ सही करें',
    en: 'Stage date is before the plan start date — please correct the start date',
  },
} as const;
