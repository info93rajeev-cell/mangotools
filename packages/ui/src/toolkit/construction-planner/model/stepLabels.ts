import type { BuildPartKind, SiteRole } from '@mangotools/runtime';
import type { BiText, SiteLanguage } from '../site/siteStrings.ts';

interface StepLabelPair {
  readonly owner: BiText;
  readonly engineer: BiText;
}

const STEP_LABELS: Readonly<Record<string, StepLabelPair>> = {
  'bars-formwork': {
    owner: { hi: 'सरिया और शटरिंग', en: 'Steel & shuttering' },
    engineer: { hi: 'सरिया और शटरिंग जाँच', en: 'Reinforcement + formwork check' },
  },
  cast: {
    owner: { hi: 'ढलाई', en: 'Concrete pour' },
    engineer: { hi: 'कंक्रीट ढलाई', en: 'Concreting' },
  },
  cured: {
    owner: { hi: 'तराई पूरी करना', en: 'Finish curing' },
    engineer: { hi: 'तराई पूरी करना', en: 'Complete curing' },
  },
  formwork: {
    owner: { hi: 'शटरिंग', en: 'Shuttering' },
    engineer: { hi: 'स्टेजिंग व शटरिंग', en: 'Staging + formwork' },
  },
  bars: {
    owner: { hi: 'सरिया', en: 'Steel bars' },
    engineer: { hi: 'सरिया साइन-ऑफ़', en: 'Reinforcement sign-off' },
  },
  deshuttered: {
    owner: { hi: 'बल्ली खोलना', en: 'Remove props' },
    engineer: { hi: 'अनुमति से बल्ली खोलना', en: 'Deshutter with permission' },
  },
  masonry: {
    owner: { hi: 'ईंट की चिनाई', en: 'Brickwork' },
    engineer: { hi: 'बीम तल तक चिनाई', en: 'Masonry to beam soffit' },
  },
  plaster: {
    owner: { hi: 'प्लास्टर', en: 'Plaster' },
    engineer: { hi: 'प्लास्टर 12/15 mm', en: 'Plaster 12/15 mm' },
  },
  paint: {
    owner: { hi: 'पेंट', en: 'Paint' },
    engineer: { hi: 'पुट्टी, प्राइमर, 2 कोट पेंट', en: 'Putty, primer, 2 coats' },
  },
  base: {
    owner: { hi: 'वॉटरप्रूफिंग / बेस', en: 'Base / waterproofing' },
    engineer: { hi: 'वॉटरप्रूफिंग / स्क्रीड', en: 'Waterproofing / screed' },
  },
  tile: {
    owner: { hi: 'टाइल', en: 'Tiles' },
    engineer: { hi: 'टाइलिंग व ग्राउटिंग', en: 'Tiling + grouting' },
  },
  frame: {
    owner: { hi: 'चौखट', en: 'Frame' },
    engineer: { hi: 'चौखट साहुल में लगाना', en: 'Fix the frame plumb' },
  },
  shutter: {
    owner: { hi: 'पल्ला और फिटिंग', en: 'Shutter & fittings' },
    engineer: { hi: 'पल्ला व हार्डवेयर', en: 'Shutter + hardware' },
  },
  conduit: {
    owner: { hi: 'पाइप और बॉक्स', en: 'Conduit & boxes' },
    engineer: { hi: 'कंड्यूट व बॉक्स', en: 'Conduit + boxes' },
  },
  wire: {
    owner: { hi: 'तार', en: 'Wiring' },
    engineer: { hi: 'तार खींचना', en: 'Pull wires' },
  },
  'fittings-test': {
    owner: { hi: 'फिटिंग और जाँच', en: 'Fittings & check' },
    engineer: { hi: 'फिटिंग व IR/कंटिन्यूटी टेस्ट', en: 'Fittings + IR/continuity test' },
  },
  pit: {
    owner: { hi: 'अर्थिंग गड्ढा', en: 'Earthing pit' },
    engineer: { hi: 'अर्थ पिट व इलेक्ट्रोड', en: 'Earth pit + electrode' },
  },
  connected: {
    owner: { hi: 'मुख्य बोर्ड से जोड़ना', en: 'Join to the main board' },
    engineer: { hi: 'MET से जोड़ना', en: 'Connect to the MET' },
  },
  pipe: {
    owner: { hi: 'पाइप', en: 'Pipe' },
    engineer: { hi: 'पाइप लाइन डालना', en: 'Lay the pipe' },
  },
  'pressure-test': {
    owner: { hi: 'प्रेशर टेस्ट', en: 'Pressure test' },
    engineer: { hi: 'हाइड्रो प्रेशर टेस्ट', en: 'Hydro test' },
  },
  fixtures: {
    owner: { hi: 'नल और फिटिंग', en: 'Taps & fittings' },
    engineer: { hi: 'फिटिंग व लीक टेस्ट', en: 'Fixtures + leak test' },
  },
  placed: {
    owner: { hi: 'जगह पर रखना', en: 'Put in place' },
    engineer: { hi: 'टंकी रखना', en: 'Place the tank' },
  },
};

const LEAK: StepLabelPair = {
  owner: { hi: 'पानी भरकर लीकेज जाँच', en: 'Fill with water and check for leaks' },
  engineer: { hi: 'Drainage water test या smoke test', en: 'Drainage water or smoke test' },
};
const same = (hi: string, en: string): StepLabelPair => ({
  owner: { hi, en },
  engineer: { hi, en },
});
const TANK_JOINED = same(
  'पाइप, ओवरफ़्लो जोड़े, भरकर जाँचा',
  'Pipes and overflow joined, filled and checked',
);

/** The same stored step means different work on some parts. */
const KIND_LABELS: Partial<Record<BuildPartKind, Readonly<Record<string, StepLabelPair>>>> = {
  waste: { 'pressure-test': LEAK },
  soil: { 'pressure-test': LEAK },
  vent: { 'pressure-test': LEAK },
  rainwater: { 'pressure-test': LEAK },
  tank: { base: same('टंकी का मज़बूत चबूतरा', 'Strong tank base'), connected: TANK_JOINED },
  sump: {
    base: same('गड्ढा और पक्का तला', 'Pit and firm base'),
    placed: same('टंकी बनाना या रखना', 'Build or place the tank'),
    connected: TANK_JOINED,
  },
  pump: {
    placed: same('मोटर कसना', 'Fix the pump'),
    connected: same('पाइप और बिजली जोड़कर चलाना', 'Join pipe and power, then run it'),
  },
  chamber: {
    base: same('चैंबर और उसकी ढाल बनाना', 'Build the chamber and its slope'),
    'pressure-test': LEAK,
  },
  'sewer-line': { 'pressure-test': LEAK },
  'septic-tank': {
    base: same('टंकी बनाना', 'Build the tank'),
    'pressure-test': LEAK,
    connected: same('सीवर और हवा का पाइप जोड़ना', 'Join the sewer and air pipe'),
  },
  earthing: {
    'fittings-test': {
      owner: { hi: 'अर्थिंग की जाँच', en: 'Earthing check' },
      engineer: { hi: 'अर्थ रेज़िस्टेंस टेस्ट', en: 'Earth resistance test' },
    },
  },
};

export function modelStepLabel(
  stepKey: string,
  role: SiteRole,
  lang: SiteLanguage,
  kind?: BuildPartKind,
): string {
  const pair = (kind && KIND_LABELS[kind]?.[stepKey]) ?? STEP_LABELS[stepKey];
  return pair ? pair[role][lang] : stepKey;
}
