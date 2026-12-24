import type { EngineerStageText } from './stageCatalogEngineer.ts';

export const ENGINEER_STAGES_CORE: Readonly<Record<string, EngineerStageText>> = {
  design: {
    title: {
      hi: 'डिज़ाइन, भू-तकनीकी जाँच और GFC ड्रॉइंग',
      en: 'Design, geotechnical investigation and GFC drawings',
    },
    refs: 'IS 1892, IS 1904, IS 456, IS 1893, IS 13920',
    checks: {
      'soil-report': {
        hi: 'SBC, भूजल स्तर और नींव की सुझाई गहराई वाली soil report structural consultant को दी',
        en: 'Soil report with SBC, water table and founding depth issued to the structural consultant',
      },
      'signed-drawings': {
        hi: 'GFC structural ड्रॉइंग हस्ताक्षरित हैं और revision नंबर दर्ज है',
        en: 'GFC structural drawings are signed and the revision number is recorded',
      },
      'drawings-uploaded': {
        hi: 'Architectural, structural और MEP की ताज़ा revision अपलोड है; पुरानी revision साइट से हटाई',
        en: 'Latest architectural, structural and MEP revisions are uploaded; superseded prints are withdrawn',
      },
    },
  },
  approvals: {
    title: { hi: 'वैधानिक स्वीकृति, title और अनुबंध', en: 'Statutory approvals, title and contract' },
    refs: 'NBC 2016, स्थानीय उपनियम / local bye-laws',
    checks: {
      title: {
        hi: 'Title और सीमांकन (demarcation) मौके की नाप से मिलाया',
        en: 'Title and demarcation are reconciled with the site survey',
      },
      permit: {
        hi: 'स्वीकृत नक्शा और commencement की अनुमति साइट फ़ाइल में है',
        en: 'Sanctioned plan and permission to commence are in the site file',
      },
      contract: {
        hi: 'BOQ, specification, RA bill के चरण और retention अनुबंध में लिखे हैं',
        en: 'BOQ, specification, RA bill milestones and retention are in the contract',
      },
    },
  },
  'site-setup': {
    title: { hi: 'साइट mobilisation', en: 'Site mobilisation' },
    refs: 'IS 4082, IS 456 cl. 5.4',
    checks: {
      'water-power': {
        hi: 'मिश्रण के पानी की जाँच रिपोर्ट है; पानी और बिजली का connection चालू है',
        en: 'Mixing water test report is available; water and power connections are live',
      },
      'cement-store': {
        hi: 'सीमेंट ज़मीन से ऊपर, दीवार से दूर और FIFO क्रम में रखा है',
        en: 'Cement is stored off the floor, clear of walls and used first-in first-out',
      },
      'safety-kit': {
        hi: 'PPE, first aid और toolbox talk का register चालू है',
        en: 'PPE, first aid and toolbox-talk register are in use',
      },
      'temp-power': {
        hi: 'अस्थायी DB में 30 mA RCCB, MCB और अर्थिंग है; test button से trip दर्ज है',
        en: 'Temporary DB has a 30 mA RCCB, MCBs and earthing; the test-button trip is recorded',
      },
    },
  },
  layout: {
    title: {
      hi: 'सेटिंग आउट: ग्रिड, TBM और कॉलम सेंटर',
      en: 'Setting out: grid, TBM and column centres',
    },
    refs: 'ड्रॉइंग की ग्रिड / drawing grid',
    checks: {
      setbacks: {
        hi: 'Setback स्वीकृत नक्शे से मिलाए और TBM स्थापित किया',
        en: 'Setbacks match the sanctioned plan and a TBM is established',
      },
      diagonals: {
        hi: 'ग्रिड के विकर्ण और 3-4-5 जाँच specification की tolerance में हैं',
        en: 'Grid diagonals and 3-4-5 check are within the specified tolerance',
      },
      'column-centres': {
        hi: 'कॉलम सेंटर और orientation footing layout से मिलाए; offset pegs सुरक्षित हैं',
        en: 'Column centres and orientation match the footing layout; offset pegs are protected',
      },
    },
  },
  excavation: {
    title: {
      hi: 'नींव की खुदाई और founding strata की जाँच',
      en: 'Foundation excavation and founding strata check',
    },
    refs: 'IS 3764, IS 1904',
    checks: {
      depth: {
        hi: 'Founding level (RL) और गड्ढे का साइज़ working space सहित जाँचा',
        en: 'Founding level (RL) and pit size including working space are checked',
      },
      'soil-seen': {
        hi: 'Founding strata soil report से मिलती है; इंजीनियर ने दर्ज किया',
        en: 'Founding strata agrees with the soil report and is recorded by the engineer',
      },
      'pit-safety': {
        hi: 'Side slope या shoring है; खुदी मिट्टी और मशीन किनारे से दूर हैं',
        en: 'Side slope or shoring is provided; spoil and plant are kept back from the edge',
      },
      'dry-pit': {
        hi: 'Dewatering पूरी है; ढीली और मुलायम मिट्टी हटाई',
        en: 'Dewatering is complete; loose and soft material is removed',
      },
    },
  },
  pcc: {
    title: {
      hi: 'Anti-termite उपचार और PCC (leveling course)',
      en: 'Anti-termite treatment and PCC levelling course',
    },
    refs: 'IS 6313 (Part 2), IS 456',
    checks: {
      termite: {
        hi: 'रसायन, dose और treated area का रिकॉर्ड व गारंटी ली',
        en: 'Chemical, dosage and treated area are recorded and the guarantee obtained',
      },
      'pcc-level': {
        hi: 'PCC का grade, मोटाई, projection और top level ड्रॉइंग से मिलाए',
        en: 'PCC grade, thickness, projection and top level match the drawing',
      },
    },
  },
  footing: {
    title: {
      hi: 'फुटिंग: reinforcement, shuttering और concreting',
      en: 'Footing: reinforcement, formwork and concreting',
    },
    refs: 'IS 456 cl. 15, 26.4, 34; IS 13920',
    checks: {
      'footing-steel': {
        hi: 'Mesh का व्यास, spacing, दिशा और anchorage BBS व ड्रॉइंग से मिलाए',
        en: 'Mesh diameter, spacing, direction and anchorage match the BBS and drawing',
      },
      'footing-cover': {
        hi: 'Cover blocks ड्रॉइंग के clear cover के अनुसार लगे हैं',
        en: 'Cover blocks give the clear cover shown on the drawing',
      },
      'starter-bars': {
        hi: 'Starter bars की संख्या, position, Ld और ties जाँचे; template से बाँधे',
        en: 'Starter bar number, position, Ld and ties are checked and held by a template',
      },
      'footing-cubes': {
        hi: 'Pour card भरा, slump लिखा और cube set पर ID व तारीख़ डाली',
        en: 'Pour card completed, slump recorded and cube set marked with ID and date',
      },
    },
  },
  plinth: {
    title: { hi: 'पेडेस्टल और प्लिंथ बीम', en: 'Pedestals and plinth beam' },
    refs: 'IS 456 cl. 26, IS 13920',
    checks: {
      'plinth-steel': {
        hi: 'Plinth beam की longitudinal bars, stirrup zone, lap की जगह और cover जाँचे',
        en: 'Plinth beam longitudinal bars, stirrup zones, lap locations and cover are checked',
      },
      'plinth-level': {
        hi: 'Plinth level TBM से जाँचा और स्वीकृत नक्शे से मिलाया',
        en: 'Plinth level is checked from the TBM against the sanctioned plan',
      },
      'pipe-sleeves': {
        hi: 'पानी, drain और incoming cable के sleeves MEP ड्रॉइंग के अनुसार हैं; बिना अनुमति बीम में छेद नहीं',
        en: 'Water, drain and incoming cable sleeves follow the MEP drawing; no beam opening without approval',
      },
    },
  },
  backfill: {
    title: { hi: 'बैकफ़िलिंग और compaction', en: 'Backfilling and compaction' },
    refs: 'IS 2720 (Part 7, 28), IS 6313 (Part 2), IS 3043, IS 1742',
    checks: {
      layers: {
        hi: 'परत की मोटाई और OMC नियंत्रित हैं; field density test का नतीजा दर्ज है',
        en: 'Layer thickness and OMC are controlled; field density results are recorded',
      },
      'backfill-termite': {
        hi: 'Backfill और plinth fill का anti-termite उपचार दर्ज है',
        en: 'Anti-termite treatment of backfill and plinth fill is recorded',
      },
      dpc: {
        hi: 'DPC की मोटाई, mix और निरंतरता ड्रॉइंग से मिलाई',
        en: 'DPC thickness, mix and continuity match the drawing',
      },
      'earth-pit': {
        hi: 'Earth electrode की जगह, inspection chamber और MET तक earthing conductor का route IS 3043 के अनुसार है',
        en: 'Electrode position, inspection chamber and earthing conductor route to the MET follow IS 3043',
      },
      'under-floor-drain': {
        hi: 'Building drain का invert, gradient, bedding और water test (कम से कम 1.5 m head, 10 मिनट) दर्ज है',
        en: 'Building drain inverts, gradient, bedding and water test (at least 1.5 m head, 10 minutes) are recorded',
      },
    },
  },
  columns: {
    title: {
      hi: 'RCC कॉलम: reinforcement, formwork और casting',
      en: 'RCC columns: reinforcement, formwork and casting',
    },
    refs: 'IS 456 cl. 26.2.5, 26.5.3; IS 13920',
    checks: {
      'column-steel': {
        hi: 'Main bars, tie spacing (confining zone सहित), 135° hook और lap की जगह व लंबाई जाँची',
        en: 'Main bars, tie spacing including confining zones, 135° hooks and lap location and length are checked',
      },
      'column-plumb': {
        hi: 'Formwork की plumb, alignment और bracing specification की tolerance में हैं',
        en: 'Formwork plumb, alignment and bracing are within the specified tolerance',
      },
      'column-curing': {
        hi: 'Curing का तरीका, शुरू तारीख़ और अवधि register में है',
        en: 'Curing method, start date and period are in the register',
      },
    },
  },
  'slab-steel': {
    title: {
      hi: 'बीम-स्लैब: staging, formwork और reinforcement',
      en: 'Beam and slab: staging, formwork and reinforcement',
    },
    refs: 'IS 14687, IS 456 cl. 11, 26.3, 26.4',
    checks: {
      props: {
        hi: 'Staging का spacing, bracing, base plate और नीचे की back-propping design के अनुसार हैं',
        en: 'Staging spacing, bracing, base plates and back-propping below follow the design',
      },
      'slab-bars': {
        hi: 'Main bar की दिशा, spacing, anchorage, lap zone और extra top bars BBS से मिलाकर sign-off किया',
        en: 'Main bar direction, spacing, anchorage, lap zones and extra top bars are signed off against the BBS',
      },
      'slab-cover': {
        hi: 'Bottom cover blocks और top bars के chairs लगे हैं; effective depth जाँची',
        en: 'Bottom cover blocks and top-bar chairs are fixed; effective depth is checked',
      },
      'slab-electric': {
        hi: 'Conduit bottom और top steel के बीच बँधा है; crossing, deep box, fan hook और fish wire जाँचे',
        en: 'Conduits are tied between bottom and top steel; crossings, deep boxes, fan hooks and fish wires are checked',
      },
      'slab-plumbing': {
        hi: 'Sunken depth, sleeve का size और जगह ड्रॉइंग से मिली; बिना अनुमति सरिया नहीं काटा',
        en: 'Sunken depth and sleeve size and position match the drawing; no bar is cut without approval',
      },
      'stair-steel': {
        hi: 'Waist slab, landing और cantilever की main bars, development length और top steel जाँचे',
        en: 'Main bars, development length and top steel of waist slabs, landings and cantilevers are checked',
      },
    },
  },
  'slab-concrete': {
    title: { hi: 'बीम-स्लैब concreting', en: 'Beam and slab concreting' },
    refs: 'IS 456 cl. 13, 15; IS 1199, IS 516',
    checks: {
      weather: {
        hi: 'Pour sequence, construction joint, standby vibrator और बारिश की योजना तय है',
        en: 'Pour sequence, construction joint, standby vibrator and rain plan are agreed',
      },
      'no-extra-water': {
        hi: 'Mix, w/c ratio और slump दर्ज हैं; साइट पर पानी नहीं मिलाया',
        en: 'Mix, w/c ratio and slump are recorded; no water added on site',
      },
      'slab-cubes': {
        hi: 'Cube की संख्या pour volume के अनुसार है; ID, 7 और 28 दिन की तारीख़ दर्ज है',
        en: 'Cube numbers suit the pour volume; IDs and 7 and 28 day test dates are recorded',
      },
      'curing-start': {
        hi: 'Curing का तरीका, शुरू समय और इंजीनियर की तय अवधि दर्ज है',
        en: 'Curing method, start time and the engineer’s period are recorded',
      },
    },
  },
  'prop-removal': {
    title: { hi: 'Deshuttering और staging हटाना', en: 'Deshuttering and staging removal' },
    refs: 'IS 456 cl. 11.3, IS 14687',
    checks: {
      'prop-permission': {
        hi: 'Cube strength और slab की उम्र देखकर लिखित stripping permission दी',
        en: 'Written stripping permission is given after checking cube strength and slab age',
      },
      'prop-span': {
        hi: '6 m से लंबी beam में 21 दिन, cantilever, transfer member और PPC/PSC का stripping समय अलग तय है',
        en: 'Beams over 6 m keep props for 21 days; cantilevers, transfer members and PPC/PSC concrete have their own time',
      },
      'upper-load': {
        hi: 'ऊपरी floor के staging load के लिए back-propping जाँची',
        en: 'Back-propping is checked for staging loads from the floor above',
      },
    },
  },
};
