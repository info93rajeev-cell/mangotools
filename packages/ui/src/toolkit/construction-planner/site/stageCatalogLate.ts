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
        id: 'conduit-straight',
        group: 'electric',
        added: true,
        hi: 'बिजली की पाइप सीधी खड़ी या आड़ी है और सब बॉक्स लगे हैं',
        en: 'Electric pipes run straight up or across and all boxes are fixed',
      },
      {
        id: 'apart-water',
        group: 'electric',
        added: true,
        hi: 'बिजली की पाइप पानी की पाइप से अलग है और उसके नीचे नहीं है',
        en: 'Electric pipes are apart from water pipes and not under them',
      },
      {
        id: 'pull-wire',
        group: 'electric',
        added: true,
        hi: 'हर पाइप में तार चलाकर देखा, कोई पाइप बंद नहीं है',
        en: 'A wire was passed through every pipe and none is blocked',
      },
      {
        id: 'pressure-test',
        group: 'water',
        hi: 'प्लास्टर से पहले नल की पाइप का प्रेशर टेस्ट किया',
        en: 'Water supply pipes are pressure tested before plaster',
      },
      {
        id: 'drain-slope',
        group: 'water',
        added: true,
        hi: 'निकासी पाइप में ढाल है, हर जगह ट्रैप है और हवा का पाइप छत के ऊपर तक जाता है',
        en: 'Drain pipes slope, every outlet has a trap and the air pipe goes above the roof',
      },
      {
        id: 'drain-test',
        group: 'water',
        added: true,
        hi: 'निकासी पाइप में पानी भरकर देखा, हर जोड़ सूखा है',
        en: 'Drain pipes were filled with water and every joint is dry',
      },
      {
        id: 'photos',
        group: 'cover',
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
];
