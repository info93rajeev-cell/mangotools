import type { SiteRole } from '@mangotools/runtime';
import type { BiText } from '../site/siteStrings.ts';

export const tourStrings = {
  menu: { hi: 'ऐप कैसे चलाएँ', en: 'How to use' },
  titleOwner: { hi: 'घर मालिक: ऐप कैसे चलाएँ', en: 'Home owner: how to use the app' },
  titleEngineer: { hi: 'इंजीनियर: ऐप कैसे चलाएँ', en: 'Engineer: how to use the app' },
  skip: { hi: 'छोड़ें', en: 'Skip' },
  pause: { hi: 'रोकें', en: 'Pause' },
  play: { hi: 'चलाएँ', en: 'Continue' },
  replay: { hi: 'फिर से देखें', en: 'Watch again' },
  back: { hi: 'पीछे', en: 'Back' },
  next: { hi: 'आगे', en: 'Next' },
  start: { hi: 'अब शुरू करें', en: 'Start now' },
  step: { hi: 'कदम', en: 'Step' },
  again: {
    hi: 'यह बाद में मेनू से फिर देख सकते हैं।',
    en: 'You can watch this again from the menu.',
  },
} as const satisfies Record<string, BiText>;

export interface TourCaption {
  title: BiText;
  text: BiText;
}

export const TOUR_CAPTIONS: Readonly<Record<SiteRole, readonly TourCaption[]>> = {
  owner: [
    {
      title: { hi: 'पहले घर की जानकारी भरें', en: 'First, tell us about the house' },
      text: {
        hi: 'नाप, मंज़िल और शुरू करने की तारीख़ लिखें। पूरे काम की योजना अपने-आप बन जाती है।',
        en: 'Enter the size, floors and start date. The full plan is made for you.',
      },
    },
    {
      title: { hi: 'रोज़ “आज” खोलें', en: 'Open Today every day' },
      text: {
        hi: 'आज कौन-सा काम है, आगे क्या है और क्या कम पड़ रहा है, सब यहीं दिखता है।',
        en: 'See today’s work, what comes next and what is running short.',
      },
    },
    {
      title: { hi: '“काम” में जाँचकर टिक लगाएँ', en: 'Check and tick in Work' },
      text: {
        hi: 'हर चरण की जाँच पूरी करें। कोई काम ग़लत क्रम में हो तो ऐप पहले चेतावनी देता है।',
        en: 'Finish the checks of each stage. The app warns you if the order is wrong.',
      },
    },
    {
      title: { hi: 'मज़दूर, सामान और पैसा लिखें', en: 'Record labour, material and money' },
      text: {
        hi: 'हाज़िरी एक टच में, सामान आते ही और भुगतान देते ही। कुल और बकाया ऐप जोड़ता है।',
        en: 'Mark attendance in one tap. The app adds up the totals and what you still owe.',
      },
    },
    {
      title: { hi: 'घर को 3D में बनते देखें', en: 'Watch the house grow in 3D' },
      text: {
        hi: '“3D प्रगति” (फ़ोन पर “और” में) खोलकर कमरा चुनें। ईंट, प्लास्टर और पेंट कहाँ तक पहुँचा, दिखेगा। ड्रॉइंग इंजीनियर जोड़ सकता है।',
        en: 'Open 3D progress (under More on a phone) and choose a room to see brick, plaster and paint. Your engineer can add the drawings.',
      },
    },
    {
      title: { hi: 'पर्ची भेजें, बैकअप रखें', en: 'Send slips and keep a backup' },
      text: {
        hi: 'मज़दूर को उसके हिस्से की पर्ची भेजें। सब कुछ इसी ब्राउज़र में रहता है, इसलिए हफ़्ते में एक बार बैकअप लें।',
        en: 'Send each worker his own slip. Data stays in this browser, so take a backup every week.',
      },
    },
  ],
  engineer: [
    {
      title: { hi: 'पहले ड्रॉइंग जोड़ें', en: 'First, add the drawings' },
      text: {
        hi: '“ड्रॉइंग” में PDF डालें। कंप्यूटर से बनी PDF से हिस्से और नाप पढ़े जा सकते हैं।',
        en: 'Add PDFs under Drawings. Marks and sizes can be read from CAD PDFs.',
      },
    },
    {
      title: { hi: 'हिस्से और नाप पढ़वाएँ', en: 'Read the parts and sizes' },
      text: {
        hi: '“हिस्से ढूँढें” और “तालिका से माप पढ़ें” दबाएँ। हर नाप ड्रॉइंग से मिलाकर ही स्वीकार करें।',
        en: 'Press Find parts and Read sizes. Check each value against the sheet before you accept it.',
      },
    },
    {
      title: { hi: '3D में रखें', en: 'Place them in 3D' },
      text: {
        hi: 'ग्रिड ऐप पढ़ता है, ऊँचाई आप भरते हैं। पुष्टि के बाद ढाँचा, कमरे और दीवारें खड़ी हो जाती हैं।',
        en: 'The app reads the grid and you enter the heights. Confirm to raise the frame, rooms and walls.',
      },
    },
    {
      title: { hi: 'कंक्रीट और सरिया जाँचें', en: 'Check concrete and bars' },
      text: {
        hi: 'कवर, लैप, हुक और छत के सरिये की दिशा देखें, फिर रिवीज़न सहेजें। कटाई से पहले सूची खुद जाँचें।',
        en: 'Check cover, laps, hooks and slab direction, then save a revision. Verify the list before cutting.',
      },
    },
    {
      title: { hi: 'साइट का काम दर्ज करें', en: 'Record the site work' },
      text: {
        hi: '“साइट” के “3D प्रगति” में हिस्सा दबाएँ और कदम दर्ज करें। जो काम पहले होना चाहिए, ऐप उसका नाम बताता है।',
        en: 'Under Site, open 3D progress, tap a part and record the step. The app names the work that must come first.',
      },
    },
    {
      title: { hi: 'रिपोर्ट, पर्ची और बैकअप', en: 'Reports, slips and backup' },
      text: {
        hi: 'सरिया सूची प्रिंट करें, मज़दूर को पर्ची भेजें और हर बड़े बदलाव के बाद बैकअप लें।',
        en: 'Print the bar list, send work slips and take a backup after every big change.',
      },
    },
  ],
};

export const ART = {
  ownerTabs: [
    { hi: 'आज', en: 'Today' },
    { hi: 'काम', en: 'Work' },
    { hi: 'मज़दूर', en: 'Labour' },
    { hi: 'सामान', en: 'Material' },
    { hi: 'पैसा', en: 'Money' },
    { hi: '3D प्रगति', en: '3D' },
    { hi: 'ड्रॉइंग', en: 'Drawings' },
  ],
  engineerTabs: [
    { hi: 'प्रोजेक्ट', en: 'Project' },
    { hi: 'ड्रॉइंग', en: 'Drawings' },
    { hi: 'हिस्से', en: 'Members' },
    { hi: 'सरिया सूची', en: 'BBS' },
    { hi: 'रिपोर्ट', en: 'Reports' },
    { hi: 'साइट · 3D', en: 'Site · 3D' },
  ],
  area: { hi: 'नाप', en: 'Area' },
  floors: { hi: 'मंज़िल', en: 'Floors' },
  startDate: { hi: 'तारीख़', en: 'Start' },
  makePlan: { hi: 'योजना बनाएँ', en: 'Make plan' },
  foundation: { hi: 'नींव', en: 'Foundation' },
  structure: { hi: 'ढाँचा', en: 'Structure' },
  walls: { hi: 'दीवारें', en: 'Walls' },
  finishing: { hi: 'फ़िनिशिंग', en: 'Finishing' },
  todayWork: { hi: 'आज का काम', en: 'Today’s work' },
  nextWork: { hi: 'आगे: कॉलम', en: 'Next: columns' },
  lowCement: { hi: 'सीमेंट कम है', en: 'Cement is low' },
  checkDepth: { hi: 'गहराई नापी', en: 'Depth measured' },
  checkBars: { hi: 'सरिया जाँचा', en: 'Bars checked' },
  removeProps: { hi: 'बल्ली खोलना', en: 'Remove props' },
  waitDays: { hi: 'अभी रुकें', en: 'Wait' },
  fullDay: { hi: 'पूरा', en: 'Full' },
  halfDay: { hi: 'आधा', en: 'Half' },
  cement: { hi: 'सीमेंट', en: 'Cement' },
  bags: { hi: '50 बोरी', en: '50 bags' },
  toPay: { hi: 'देना बाकी', en: 'Still to pay' },
  brick: { hi: 'ईंट', en: 'Brick' },
  plaster: { hi: 'प्लास्टर', en: 'Plaster' },
  paint: { hi: 'पेंट', en: 'Paint' },
  slip: { hi: 'काम की पर्ची', en: 'Work slip' },
  backup: { hi: 'बैकअप', en: 'Backup' },
  addDrawing: { hi: 'ड्रॉइंग जोड़ें', en: 'Add drawing' },
  findParts: { hi: 'हिस्से ढूँढें', en: 'Find parts' },
  readSizes: { hi: 'माप पढ़ें', en: 'Read sizes' },
  height: { hi: 'ऊँचाई 3000', en: 'Height 3000' },
  confirm: { hi: 'पुष्टि करें', en: 'Confirm' },
  cover: { hi: 'कवर 25', en: 'Cover 25' },
  revision: { hi: 'रिवीज़न सहेजें', en: 'Save revision' },
  record: { hi: 'दर्ज करें', en: 'Record' },
  pipeFirst: { hi: 'पहले पाइप टेस्ट: CW3', en: 'Pipe test first: CW3' },
  barList: { hi: 'सरिया सूची', en: 'Bar list' },
} as const;
