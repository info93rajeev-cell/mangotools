import type { StageTemplateMeta } from './stageStrings.ts';

export const STAGE_CATALOG_EARLY: readonly StageTemplateMeta[] = [
  {
    id: 'design',
    phase: 'prepare',
    each: 'once',
    days: 21,
    hi: 'नक्शा, मिट्टी जाँच और स्ट्रक्चर ड्रॉइंग',
    en: 'House plan, soil test and structural drawings',
    checks: [
      {
        id: 'soil-report',
        hi: 'मिट्टी जाँच की रिपोर्ट स्ट्रक्चर इंजीनियर को दे दी',
        en: 'Soil report given to the structural engineer',
      },
      {
        id: 'signed-drawings',
        hi: 'स्ट्रक्चर ड्रॉइंग पर इंजीनियर के हस्ताक्षर हैं',
        en: 'Structural drawings are signed by the engineer',
      },
      {
        id: 'drawings-uploaded',
        hi: 'सभी ड्रॉइंग इस प्रोजेक्ट में अपलोड कर दीं',
        en: 'All drawings are uploaded to this project',
      },
    ],
  },
  {
    id: 'approvals',
    phase: 'prepare',
    each: 'once',
    days: 30,
    hold: true,
    hi: 'नक्शा पास और ज़मीन के कागज़',
    en: 'Building permission and land papers',
    checks: [
      {
        id: 'title',
        hi: 'ज़मीन के कागज़ और सीमा की नाप सही है',
        en: 'Land papers and plot boundary are verified',
      },
      {
        id: 'permit',
        hi: 'स्थानीय निकाय से नक्शा पास है',
        en: 'Local authority has approved the plan',
      },
      {
        id: 'contract',
        hi: 'ठेकेदार से लिखित समझौता है और भुगतान काम के चरण से जुड़ा है',
        en: 'Written contract links payments to finished stages',
      },
    ],
  },
  {
    id: 'site-setup',
    phase: 'prepare',
    each: 'once',
    days: 5,
    hi: 'साइट की तैयारी',
    en: 'Site preparation',
    checks: [
      {
        id: 'water-power',
        hi: 'पानी और अस्थायी बिजली चालू है',
        en: 'Water and temporary power are working',
      },
      {
        id: 'cement-store',
        hi: 'सीमेंट रखने की सूखी जगह तैयार है',
        en: 'A dry, raised cement store is ready',
      },
      {
        id: 'safety-kit',
        hi: 'मज़दूरों के लिए हेलमेट, जूते और प्राथमिक उपचार है',
        en: 'Helmets, shoes and first aid are on site',
      },
      {
        id: 'temp-power',
        added: true,
        hi: 'अस्थायी बिजली बोर्ड में RCCB और अर्थिंग है, टेस्ट बटन दबाने पर बिजली कटी, तार पानी से दूर हैं',
        en: 'The temporary power board has an RCCB and earthing, its test button cuts the power, and cables are clear of water',
      },
    ],
  },
  {
    id: 'layout',
    phase: 'foundation',
    each: 'once',
    days: 2,
    hold: true,
    hi: 'ले-आउट (ज़मीन पर नक्शे की मार्किंग)',
    en: 'Setting out the building on the ground',
    checks: [
      {
        id: 'setbacks',
        hi: 'चारों तरफ़ छोड़ी जगह पास नक्शे के अनुसार है',
        en: 'Setbacks match the approved plan',
      },
      { id: 'diagonals', hi: 'दोनों विकर्ण बराबर हैं', en: 'Both diagonals are equal' },
      {
        id: 'column-centres',
        hi: 'कॉलम के सेंटर ड्रॉइंग से मिलाए',
        en: 'Column centres match the drawing',
      },
    ],
  },
  {
    id: 'excavation',
    phase: 'foundation',
    each: 'once',
    days: 5,
    hold: true,
    hi: 'नींव की खुदाई',
    en: 'Foundation excavation',
    checks: [
      {
        id: 'depth',
        hi: 'गहराई और चौड़ाई ड्रॉइंग के अनुसार है',
        en: 'Depth and width match the drawing',
      },
      {
        id: 'soil-seen',
        hi: 'इंजीनियर ने गड्ढे की मिट्टी देखी',
        en: 'The engineer has inspected the soil at the bottom',
      },
      {
        id: 'pit-safety',
        hi: 'गहरे गड्ढे की दीवारें सुरक्षित हैं और घेरा लगा है',
        en: 'Deep pits are supported or sloped, and fenced',
      },
      {
        id: 'dry-pit',
        hi: 'गड्ढे में पानी या ढीली मिट्टी नहीं है',
        en: 'No water or loose soil in the pits',
      },
    ],
  },
  {
    id: 'pcc',
    phase: 'foundation',
    each: 'once',
    days: 2,
    hi: 'दीमक उपचार और PCC',
    en: 'Anti-termite treatment and PCC',
    checks: [
      {
        id: 'termite',
        hi: 'दीमक की दवा हुई और उसका रिकॉर्ड लिया',
        en: 'Anti-termite treatment is done and recorded',
      },
      {
        id: 'pcc-level',
        hi: 'PCC की मोटाई और लेवल जाँचा',
        en: 'PCC thickness and level are checked',
      },
    ],
  },
  {
    id: 'footing',
    phase: 'foundation',
    each: 'once',
    days: 6,
    hold: true,
    hi: 'फुटिंग का सरिया और कंक्रीट',
    en: 'Footing steel and concrete',
    checks: [
      {
        id: 'footing-steel',
        hi: 'ढलाई से पहले सरिये का साइज़ और दूरी ड्रॉइंग से मिलाई',
        en: 'Bar size and spacing match the drawing before concreting',
      },
      { id: 'footing-cover', hi: 'कवर ब्लॉक लगे हैं', en: 'Cover blocks are in place' },
      {
        id: 'starter-bars',
        hi: 'कॉलम का सरिया सही जगह बँधा है',
        en: 'Column starter bars are in position',
      },
      { id: 'footing-cubes', hi: 'कंक्रीट के क्यूब सैंपल लिए', en: 'Concrete cube samples are taken' },
    ],
  },
  {
    id: 'plinth',
    phase: 'foundation',
    each: 'once',
    days: 8,
    hold: true,
    hi: 'प्लिंथ तक कॉलम और प्लिंथ बीम',
    en: 'Columns to plinth and plinth beam',
    checks: [
      {
        id: 'plinth-steel',
        hi: 'ढलाई से पहले बीम का सरिया जाँचा',
        en: 'Beam steel is checked before concreting',
      },
      {
        id: 'plinth-level',
        hi: 'प्लिंथ सड़क और बारिश के पानी से ऊपर है',
        en: 'Plinth is above road and flood level',
      },
      {
        id: 'pipe-sleeves',
        hi: 'पानी, सीवर और बिजली केबल की पाइप की जगह छोड़ी और मुँह बंद किए',
        en: 'Sleeves are left for water, drain and electric cable pipes, and their ends are closed',
      },
    ],
  },
  {
    id: 'backfill',
    phase: 'foundation',
    each: 'once',
    days: 5,
    hold: true,
    holdAdded: true,
    hi: 'मिट्टी भराई और कुटाई',
    en: 'Backfilling and compaction',
    checks: [
      {
        id: 'layers',
        hi: 'मिट्टी परतों में डालकर पानी और मशीन से कुटाई की',
        en: 'Soil is filled in layers, watered and compacted',
      },
      {
        id: 'backfill-termite',
        hi: 'भराई और फ़र्श के नीचे दीमक की दवा हुई',
        en: 'Backfill and floor base are treated for termites',
      },
      {
        id: 'dpc',
        hi: 'दीवार के नीचे सीलन रोकने की परत (DPC) पूरी लगी है',
        en: 'The damp-proof course (DPC) under the walls is complete',
      },
      {
        id: 'earth-pit',
        added: true,
        hi: 'अर्थिंग के गड्ढे की जगह नींव से दूर तय की और अर्थ तार की पाइप मुख्य बोर्ड तक डाली',
        en: 'The earth pit place is fixed away from the foundation and a pipe for the earth wire runs to the main board',
      },
      {
        id: 'under-floor-drain',
        added: true,
        hi: 'फ़र्श के नीचे निकासी पाइप हो तो उसकी ढाल देखी, पानी भरकर जाँची, फिर मिट्टी डाली',
        en: 'Any drain pipe under the floor was checked for slope and filled with water to test, then covered',
      },
    ],
  },
];
