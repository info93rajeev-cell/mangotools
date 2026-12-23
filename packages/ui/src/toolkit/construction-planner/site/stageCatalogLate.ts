import type { StageTemplateMeta } from './stageStrings.ts';

export const STAGE_CATALOG_LATE: readonly StageTemplateMeta[] = [
  {
    id: 'brickwork',
    phase: 'walls',
    each: 'floor',
    days: 12,
    hi: 'ईंट / ब्लॉक की चिनाई',
    en: 'Brick or block masonry',
    checks: [
      {
        id: 'bricks-soaked',
        hi: 'ईंटें लगाने से पहले भिगोईं (AAC ब्लॉक में निर्माता का नियम)',
        en: "Bricks were soaked (for AAC follow the maker's instructions)",
      },
      { id: 'wall-plumb', hi: 'दीवार सीधी और लेवल में है', en: 'Walls are plumb and level' },
      {
        id: 'openings',
        hi: 'दरवाज़े-खिड़की का साइज़ और लिंटल ड्रॉइंग से मिलाया',
        en: 'Openings and lintels match the drawing',
      },
      {
        id: 'lintel-sunshade',
        hi: 'लिंटल दोनों तरफ़ दीवार पर टिका है और छज्जे का सरिया ऊपर की तरफ़ है',
        en: 'Lintels bear on the wall at both sides and sunshade steel is at the top',
      },
    ],
  },
  {
    id: 'services',
    phase: 'walls',
    each: 'floor',
    days: 7,
    hold: true,
    hi: 'बिजली और पानी की पाइपलाइन',
    en: 'Electrical and plumbing pipes',
    checks: [
      {
        id: 'points-marked',
        hi: 'मालिक ने हर बिजली पॉइंट और नल की जगह दीवार पर देखी',
        en: 'The owner has approved every point and tap on the wall',
      },
      {
        id: 'pressure-test',
        hi: 'प्लास्टर से पहले पाइप का प्रेशर टेस्ट किया',
        en: 'Pipes are pressure tested before plaster',
      },
      {
        id: 'photos',
        hi: 'दीवार बंद होने से पहले पाइप की फोटो रखी',
        en: 'Photos of pipes are kept before walls are closed',
      },
    ],
  },
  {
    id: 'inside-plaster',
    phase: 'walls',
    each: 'floor',
    days: 10,
    hi: 'अंदर का प्लास्टर',
    en: 'Internal plaster',
    checks: [
      {
        id: 'mesh',
        hi: 'कंक्रीट और ईंट के जोड़ पर जाली लगी है',
        en: 'Mesh covers joints between concrete and masonry',
      },
      { id: 'plaster-curing', hi: 'प्लास्टर की तराई चालू है', en: 'Plaster is being cured' },
    ],
  },
  {
    id: 'outside-plaster',
    phase: 'walls',
    each: 'once',
    days: 10,
    hi: 'बाहर का प्लास्टर',
    en: 'External plaster',
    checks: [
      {
        id: 'scaffold',
        hi: 'पाड़ मज़बूत है और रेलिंग लगी है',
        en: 'Scaffold is firm and has guard rails',
      },
      {
        id: 'drip',
        hi: 'छज्जे और खिड़की के नीचे पानी टपकने की पट्टी बनी',
        en: 'Drip moulds are made under sills and projections',
      },
    ],
  },
  {
    id: 'roof-waterproofing',
    phase: 'finishing',
    each: 'once',
    days: 5,
    hold: true,
    hi: 'छत की वॉटरप्रूफिंग',
    en: 'Roof waterproofing',
    checks: [
      {
        id: 'roof-slope',
        hi: 'पानी की ढाल पाइप की तरफ़ है',
        en: 'The roof slopes towards the outlets',
      },
      {
        id: 'roof-pond',
        hi: 'छत पर पानी भरकर लीकेज जाँचा',
        en: 'The roof has passed a ponding test',
      },
    ],
  },
  {
    id: 'wet-waterproofing',
    phase: 'finishing',
    each: 'floor',
    days: 4,
    hold: true,
    hi: 'बाथरूम और बालकनी की वॉटरप्रूफिंग',
    en: 'Bathroom and balcony waterproofing',
    checks: [
      {
        id: 'wet-pond',
        hi: 'टाइल से पहले पानी भरकर लीकेज जाँचा',
        en: 'A ponding test passed before tiling',
      },
      {
        id: 'pipe-corners',
        hi: 'पाइप और कोनों को सील किया',
        en: 'Pipe joints and corners are sealed',
      },
    ],
  },
  {
    id: 'flooring',
    phase: 'finishing',
    each: 'floor',
    days: 10,
    hi: 'फ़र्श और टाइल',
    en: 'Flooring and tiles',
    checks: [
      {
        id: 'tile-lot',
        hi: 'सभी टाइल एक लॉट की हैं और कुछ अतिरिक्त रखी हैं',
        en: 'Tiles are from one lot and spares are kept',
      },
      { id: 'hollow', hi: 'ठोककर खोखली टाइल जाँची', en: 'Tiles are tapped to find hollow spots' },
      {
        id: 'floor-slope',
        hi: 'बाथरूम की ढाल जाली की तरफ़ है',
        en: 'Bathroom floors slope to the drain',
      },
    ],
  },
  {
    id: 'doors-windows',
    phase: 'finishing',
    each: 'floor',
    days: 5,
    hi: 'दरवाज़े और खिड़कियाँ',
    en: 'Doors and windows',
    checks: [
      { id: 'open-close', hi: 'सब आराम से खुलते और बंद होते हैं', en: 'All open and close freely' },
      {
        id: 'window-seal',
        hi: 'खिड़की के किनारे बाहर से सील हैं',
        en: 'Window edges are sealed outside',
      },
    ],
  },
  {
    id: 'inside-paint',
    phase: 'finishing',
    each: 'floor',
    days: 10,
    hi: 'अंदर की पुट्टी और पेंट',
    en: 'Internal putty and paint',
    checks: [
      {
        id: 'dry-wall',
        hi: 'पेंट से पहले दीवार पूरी तरह सूखी है',
        en: 'Walls are fully dry before painting',
      },
    ],
  },
  {
    id: 'outside-paint',
    phase: 'finishing',
    each: 'once',
    days: 7,
    hi: 'बाहर का पेंट',
    en: 'External paint',
    checks: [
      {
        id: 'cracks-filled',
        hi: 'दरारें भरकर बाहरी प्राइमर लगाया',
        en: 'Cracks are filled and exterior primer is applied',
      },
    ],
  },
  {
    id: 'fittings',
    phase: 'finishing',
    each: 'floor',
    days: 4,
    hold: true,
    hi: 'बिजली, नल और सैनिटरी फिटिंग',
    en: 'Electrical, tap and sanitary fittings',
    checks: [
      {
        id: 'earthing',
        hi: 'लाइसेंसधारी इलेक्ट्रीशियन ने अर्थिंग और RCCB जाँचा',
        en: 'A licensed electrician has tested earthing and the RCCB',
      },
      {
        id: 'insulation',
        hi: 'वायरिंग का इंसुलेशन और सही फेज़-न्यूट्रल टेस्ट हुआ, रिपोर्ट ली',
        en: 'Wiring insulation and polarity are tested and the report is kept',
      },
      { id: 'leaks', hi: 'हर नल और निकासी चलाकर देखी', en: 'Every tap and drain has been run' },
    ],
  },
  {
    id: 'outside-works',
    phase: 'finishing',
    each: 'once',
    days: 10,
    hi: 'सेप्टिक / सीवर, टंकी, नाली, गेट',
    en: 'Septic or sewer, tanks, drains and gate',
    checks: [
      {
        id: 'sewer-slope',
        hi: 'सीवर लाइन की ढाल और चैंबर जाँचे',
        en: 'Sewer slope and chambers are checked',
      },
      {
        id: 'rain-harvest',
        hi: 'बारिश के पानी का इंतज़ाम स्थानीय नियम के अनुसार है',
        en: 'Rainwater arrangement meets local rules',
      },
      {
        id: 'tank-leak',
        hi: 'ऊपर और नीचे की पानी की टंकी भरकर लीकेज जाँचा',
        en: 'Overhead and underground tanks are filled and checked for leaks',
      },
    ],
  },
  {
    id: 'final-handover',
    phase: 'handover',
    each: 'once',
    days: 5,
    hold: true,
    hi: 'अंतिम जाँच और चाबी',
    en: 'Final inspection and handover',
    checks: [
      {
        id: 'snag-list',
        hi: 'बची कमियों की सूची बनाई और ठीक कराईं',
        en: 'Snags are listed and fixed',
      },
      {
        id: 'railings',
        hi: 'सीढ़ी, बालकनी और छत के किनारे रेलिंग या मुंडेर मज़बूत लगी है',
        en: 'Stairs, balconies and the roof edge have firm railings or parapets',
      },
      {
        id: 'completion',
        hi: 'पूर्णता / रहने का प्रमाणपत्र लिया',
        en: 'Completion or occupancy certificate is obtained',
      },
      {
        id: 'warranties',
        hi: 'बिल, वारंटी और असली बने नक्शे संभालकर रखे',
        en: 'Bills, warranties and as-built drawings are kept',
      },
      {
        id: 'final-payment',
        hi: 'आख़िरी भुगतान कमियाँ ठीक होने के बाद किया',
        en: 'Final payment is made after snags are fixed',
      },
    ],
  },
];
