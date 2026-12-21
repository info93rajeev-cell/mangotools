import type { StageTemplateMeta } from './stageStrings.ts';

export const STAGE_CATALOG_STRUCTURE: readonly StageTemplateMeta[] = [
  {
    id: 'columns',
    phase: 'structure',
    each: 'floor',
    days: 5,
    hold: true,
    hi: 'कॉलम',
    en: 'Columns',
    checks: [
      {
        id: 'column-steel',
        hi: 'सरिया, रिंग और जोड़ की लंबाई ड्रॉइंग से मिलाई',
        en: 'Bars, ties and laps match the drawing',
      },
      { id: 'column-plumb', hi: 'कॉलम साहुल में सीधा है', en: 'Column shuttering is plumb' },
      {
        id: 'column-curing',
        hi: 'कॉलम पर गीली बोरी लपेटकर तराई चालू है',
        en: 'Columns are wrapped and being cured',
      },
    ],
  },
  {
    id: 'slab-steel',
    phase: 'structure',
    each: 'floor',
    days: 10,
    hold: true,
    hi: 'बीम और छत की शटरिंग व सरिया',
    en: 'Beam and slab shuttering and steel',
    checks: [
      {
        id: 'props',
        hi: 'बल्लियाँ मज़बूत ज़मीन पर, सीधी और बँधी हुई हैं',
        en: 'Props are plumb, braced and on firm support',
      },
      {
        id: 'slab-bars',
        hi: 'इंजीनियर ने बीम और छत का सरिया जाँचा',
        en: 'The engineer has checked beam and slab steel',
      },
      {
        id: 'slab-cover',
        hi: 'कवर ब्लॉक और ऊपर के सरिये की कुर्सी लगी है',
        en: 'Cover blocks and top-steel chairs are in place',
      },
      {
        id: 'conduits',
        hi: 'पंखे के बॉक्स, बिजली पाइप और प्लंबिंग की जगह लगी है',
        en: 'Fan boxes, conduits and plumbing sleeves are fixed',
      },
    ],
  },
  {
    id: 'slab-concrete',
    phase: 'structure',
    each: 'floor',
    days: 1,
    hold: true,
    hi: 'छत की ढलाई',
    en: 'Slab concreting',
    checks: [
      {
        id: 'weather',
        hi: 'बारिश से बचाव और अतिरिक्त वाइब्रेटर तैयार है',
        en: 'Rain cover and a standby vibrator are ready',
      },
      {
        id: 'no-extra-water',
        hi: 'कंक्रीट में मनमर्ज़ी से पानी नहीं मिलाया',
        en: 'No extra water was added to the concrete',
      },
      { id: 'slab-cubes', hi: 'क्यूब सैंपल लिए और तारीख लिखी', en: 'Cube samples are taken and dated' },
      {
        id: 'curing-start',
        hi: 'तराई शुरू की और इंजीनियर के बताए दिनों तक चलेगी',
        en: "Curing has started and will run for the engineer's period",
      },
    ],
  },
  {
    id: 'prop-removal',
    phase: 'structure',
    each: 'floor',
    days: 1,
    hold: true,
    hi: 'छत की बल्ली और शटरिंग खोलना',
    en: 'Removing slab props and shuttering',
    checks: [
      {
        id: 'prop-permission',
        hi: 'इंजीनियर ने बल्ली खोलने की लिखित अनुमति दी',
        en: 'The engineer has given written permission to remove props',
      },
      {
        id: 'prop-span',
        hi: '6 मीटर से लंबी बीम और छज्जे के लिए अलग समय पूछा',
        en: 'Separate timing was asked for beams over 6 m and cantilevers',
      },
      {
        id: 'upper-load',
        hi: 'ऊपर की छत की शटरिंग का वज़न इस छत पर नहीं है या इंजीनियर ने देखा है',
        en: 'Load from shuttering of the floor above has been considered',
      },
    ],
  },
];
