import type { BuildPart, BuildPartKind, BuildTrade, SiteRole } from '@mangotools/runtime';
import type { BiText, SiteLanguage } from '../site/siteStrings.ts';

export function modelText(text: BiText, lang: SiteLanguage): string {
  return text[lang];
}

/** A level number as text, or "all" for the whole house. */
export type ModelZone = string;

/** Levels that have parts, lowest first, then the whole house. */
export function modelZones(parts: readonly BuildPart[]): ModelZone[] {
  const levels = [...new Set(parts.map((part) => part.level))].sort((a, b) => a - b);
  return [...levels.map(String), 'all'];
}

/** The top level is the roof when nothing that carries a floor stands on it. */
function isRoofLevel(level: number, parts: readonly BuildPart[]): boolean {
  return (
    level > 0 &&
    !parts.some(
      (p) =>
        p.level === level &&
        (p.kind === 'column' ||
          p.kind === 'slab' ||
          (p.kind === 'wall' && p.id.startsWith('plan:'))),
    )
  );
}

export function zoneLabel(
  zone: ModelZone,
  parts: readonly BuildPart[],
  lang: SiteLanguage,
): string {
  if (zone === 'all') return lang === 'hi' ? 'पूरा घर' : 'Whole house';
  const level = Number(zone);
  if (level < 0) return lang === 'hi' ? 'नींव' : 'Foundation';
  if (level === 0) return lang === 'hi' ? 'भूतल' : 'Ground floor';
  if (isRoofLevel(level, parts)) return lang === 'hi' ? 'छत' : 'Roof';
  return lang === 'hi' ? `मंज़िल ${level}` : `Floor ${level}`;
}

export const MODEL_TRADE_LABELS: Readonly<Record<BuildTrade, BiText>> = {
  structure: { hi: 'ढाँचा', en: 'Structure' },
  finishes: { hi: 'दीवार व फ़र्श', en: 'Masonry & finishes' },
  openings: { hi: 'दरवाज़े-खिड़की', en: 'Doors & windows' },
  electrical: { hi: 'बिजली', en: 'Electrical' },
  plumbing: { hi: 'पानी', en: 'Plumbing' },
};

export const MODEL_KIND_LABELS: Readonly<Record<BuildPartKind, BiText>> = {
  footing: { hi: 'फुटिंग', en: 'Footing' },
  column: { hi: 'कॉलम', en: 'Column' },
  beam: { hi: 'बीम', en: 'Beam' },
  slab: { hi: 'छत', en: 'Slab' },
  wall: { hi: 'दीवार', en: 'Wall' },
  floor: { hi: 'फ़र्श', en: 'Floor' },
  door: { hi: 'दरवाज़ा', en: 'Door' },
  window: { hi: 'खिड़की', en: 'Window' },
  'light-circuit': { hi: 'लाइट-पंखा सर्किट', en: 'Light & fan circuit' },
  'power-circuit': { hi: 'पावर सॉकेट सर्किट', en: 'Power socket circuit' },
  'ac-circuit': { hi: 'AC सर्किट', en: 'AC circuit' },
  'distribution-board': { hi: 'मुख्य बिजली बोर्ड (DB)', en: 'Distribution board (DB)' },
  earthing: { hi: 'अर्थिंग', en: 'Earthing' },
  'cold-water': { hi: 'ठंडा पानी', en: 'Cold water pipe' },
  'hot-water': { hi: 'गरम पानी', en: 'Hot water pipe' },
  waste: { hi: 'निकासी पानी', en: 'Waste pipe' },
  soil: { hi: 'मल पाइप (soil)', en: 'Soil pipe' },
  vent: { hi: 'वेंट पाइप', en: 'Vent pipe' },
  rainwater: { hi: 'बारिश पानी पाइप', en: 'Rainwater pipe' },
  tank: { hi: 'पानी की टंकी', en: 'Water tank' },
};

interface StepLabelPair {
  readonly owner: BiText;
  readonly engineer: BiText;
}

const STEP_LABELS: Readonly<Record<string, StepLabelPair>> = {
  'bars-formwork': {
    owner: { hi: 'सरिया और शटरिंग', en: 'Steel & shuttering' },
    engineer: { hi: 'सरिया और शटरिंग जाँच', en: 'Reinforcement + formwork inspected' },
  },
  cast: {
    owner: { hi: 'ढलाई', en: 'Concrete pour' },
    engineer: { hi: 'कंक्रीट ढलाई', en: 'Concreting' },
  },
  cured: {
    owner: { hi: 'तराई पूरी', en: 'Curing done' },
    engineer: { hi: 'तराई पूरी', en: 'Curing complete' },
  },
  formwork: {
    owner: { hi: 'शटरिंग', en: 'Shuttering' },
    engineer: { hi: 'स्टेजिंग व शटरिंग', en: 'Staging + formwork' },
  },
  bars: {
    owner: { hi: 'सरिया', en: 'Steel bars' },
    engineer: { hi: 'सरिया साइन-ऑफ़', en: 'Reinforcement signed off' },
  },
  deshuttered: {
    owner: { hi: 'बल्ली खुली', en: 'Props removed' },
    engineer: { hi: 'अनुमति से बल्ली खुली', en: 'Deshuttered with permission' },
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
    engineer: { hi: 'चौखट साहुल में फ़िक्स', en: 'Frame fixed, plumb' },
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
    engineer: { hi: 'वायरिंग खींची गई', en: 'Wiring pulled' },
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
    owner: { hi: 'जोड़ा गया', en: 'Connected' },
    engineer: { hi: 'कनेक्शन पूरा', en: 'Connected' },
  },
  pipe: {
    owner: { hi: 'पाइप', en: 'Pipe' },
    engineer: { hi: 'पाइप लाइन डाली गई', en: 'Pipe laid' },
  },
  'pressure-test': {
    owner: { hi: 'प्रेशर टेस्ट', en: 'Pressure test' },
    engineer: { hi: 'हाइड्रो प्रेशर टेस्ट पास', en: 'Hydro test passed' },
  },
  fixtures: {
    owner: { hi: 'नल और फिटिंग', en: 'Taps & fittings' },
    engineer: { hi: 'फिटिंग व लीक टेस्ट', en: 'Fixtures + leak test' },
  },
  placed: {
    owner: { hi: 'रखी गई', en: 'Placed' },
    engineer: { hi: 'टंकी स्थापित', en: 'Tank placed' },
  },
};

export function modelStepLabel(stepKey: string, role: SiteRole, lang: SiteLanguage): string {
  const pair = STEP_LABELS[stepKey];
  if (!pair) return stepKey;
  return pair[role][lang];
}

export const modelStrings = {
  heading: { hi: 'घर की प्रगति 3D में', en: '3D house progress' },
  canvasLabel: {
    hi: 'घर का 3D दृश्य। तीर वाले बटन से घुमाएँ।',
    en: '3D view of the house. Use arrow keys to rotate.',
  },
  allRooms: { hi: 'सभी कमरे', en: 'All rooms' },
  roomSelectLabel: { hi: 'कमरा चुनें', en: 'Choose room' },
  allTrades: { hi: 'सब काम', en: 'All trades' },
  lookReal: { hi: 'असली रूप', en: 'Real look' },
  lookStatus: { hi: 'स्थिति के रंग', en: 'Status colours' },
  viewWhole: { hi: 'पूरा दिखाएँ', en: 'Show all' },
  zoomIn: { hi: 'बड़ा करें', en: 'Zoom in' },
  zoomOut: { hi: 'छोटा करें', en: 'Zoom out' },
  view3d: { hi: '3D दृश्य', en: '3D view' },
  viewList: { hi: 'सूची', en: 'List' },
  webglUnavailable: {
    hi: 'इस ब्राउज़र में 3D दृश्य उपलब्ध नहीं है। आप नीचे दी गई सूची से हर काम देख और दर्ज कर सकते हैं।',
    en: '3D view is not available in this browser. You can view and update every part from the list below.',
  },
  loadingViewer: { hi: '3D दृश्य लोड हो रहा है…', en: 'Loading 3D viewer…' },
  noModelTitle: { hi: 'अभी कोई 3D मॉडल नहीं जुड़ा', en: 'No 3D model yet' },
  noModelBody: {
    hi: 'पहले ड्रॉइंग खोलें और “हिस्से ढूँढें” दबाएँ। जो हिस्से आप स्वीकार करेंगे, वे यहाँ काम दर्ज करने के लिए आ जाएँगे।',
    en: 'Open a drawing first and press “Find parts”. The parts you accept appear here, ready for recording work.',
  },
  openDrawingsBtn: { hi: 'ड्रॉइंग खोलें', en: 'Open drawings' },
  noPositionsNotice: {
    hi: 'इन हिस्सों की 3D जगह अभी तय नहीं है, इसलिए सूची दिखाई है। काम यहीं दर्ज कर सकते हैं।',
    en: 'These parts have no 3D position yet, so the list is shown. You can record work here.',
  },
  sampleNotice: {
    hi: 'यह नमूना है। घर, नाप, तारीख़ें और प्रगति जाँच के लिए बनाई गई हैं, इससे निर्माण न करें।',
    en: 'Sample model only. House layout, sizes, dates and progress are for testing — do not build from them.',
  },
  selectPartPrompt: { hi: 'कोई हिस्सा दबाएँ', en: 'Select a part' },
  unconfirmedBadge: { hi: 'पुष्टि बाकी', en: 'Not confirmed' },
  unconfirmedHint: {
    hi: 'यह हिस्सा अभी पुष्टि के लिए है। पुष्टि होने से पहले इस पर काम दर्ज नहीं किया जा सकता।',
    en: 'This part is proposed and not confirmed yet. Confirm it before recording progress.',
  },
  dateLabel: { hi: 'तारीख़', en: 'Date' },
  whoLabel: { hi: 'किसने किया', en: 'Done by' },
  whoPlaceholder: { hi: 'जैसे: रामू मिस्त्री', en: 'e.g. Ramu mason' },
  noteLabel: { hi: 'नोट', en: 'Note' },
  notePlaceholder: { hi: 'क्या हुआ, क्या कमी रही', en: 'What happened or any issue' },
  recordPrefix: { hi: 'दर्ज करें: ', en: 'Record: ' },
  allDone: { hi: 'सब पूरा', en: 'All done' },
  doTomorrow: { hi: 'कल करना है', en: 'Do tomorrow' },
  undoLast: { hi: 'एक कदम वापस', en: 'Undo last step' },
  emptyHistory: {
    hi: 'इस हिस्से का कोई पुराना नोट नहीं है।',
    en: 'No history recorded for this part yet.',
  },
  guardBlockedPrefix: { hi: 'रुकिए। ', en: 'Hold on. ' },
  overrideTitle: {
    hi: 'इंजीनियर अनुमति से आगे बढ़ाएँ',
    en: 'Engineer override (record reason)',
  },
  overrideNameLabel: { hi: 'इंजीनियर का नाम', en: 'Engineer name' },
  overrideReasonLabel: { hi: 'कारण', en: 'Reason' },
  overrideCheckbox: {
    hi: 'मैं इस क्रम चेतावनी के बावजूद यह कदम दर्ज करने की ज़िम्मेदारी लेता हूँ।',
    en: 'I confirm recording this step despite the order guard warning.',
  },
  overrideMissingFields: {
    hi: 'आगे बढ़ाने के लिए इंजीनियर का नाम और कारण लिखें।',
    en: 'Enter both engineer name and reason to override.',
  },
  allowedByPrefix: { hi: 'अनुमति: ', en: 'Allowed by: ' },
  reportHeadingPrefix: { hi: 'रिपोर्ट: ', en: 'Report: ' },
  copyReport: { hi: 'रिपोर्ट कॉपी करें', en: 'Copy report' },
  reportCopied: {
    hi: 'रिपोर्ट कॉपी हो गई। अब WhatsApp में पेस्ट करें।',
    en: 'Report copied. Paste it into WhatsApp or notes.',
  },
  progressCol: { hi: 'कितना हुआ', en: 'Progress' },
  recentCol: { hi: 'हाल में हुआ', en: 'Recent work' },
  tomorrowCol: { hi: 'कल का काम', en: 'Tomorrow' },
  nothingRecent: { hi: 'अभी कुछ दर्ज नहीं', en: 'Nothing recorded yet' },
  nothingTomorrow: {
    hi: 'कोई हिस्सा चुनकर “कल करना है” दबाएँ',
    en: 'Pick a part and tap “Do tomorrow”',
  },
  listHeading: { hi: 'हिस्सों की सूची', en: 'Parts list' },
  noMatchingParts: { hi: 'इस फ़िल्टर में कोई हिस्सा नहीं है।', en: 'No parts match this filter.' },
  legendDone: { hi: 'पूरा', en: 'Done' },
  legendRunning: { hi: 'चालू', en: 'Running' },
  legendPending: { hi: 'बाकी', en: 'Pending' },
  legendBrick: { hi: 'ईंट', en: 'Brick' },
  legendPlaster: { hi: 'प्लास्टर', en: 'Plaster' },
  legendPaint: { hi: 'पेंट', en: 'Paint' },
  legendDoor: { hi: 'दरवाज़ा', en: 'Door' },
  legendLight: { hi: 'लाइट', en: 'Light' },
  legendSocket: { hi: 'सॉकेट', en: 'Socket' },
  legendAc: { hi: 'AC', en: 'AC' },
  legendCold: { hi: 'ठंडा', en: 'Cold' },
  legendHot: { hi: 'गरम', en: 'Hot' },
  legendWaste: { hi: 'निकासी', en: 'Waste' },
  specHeading: { hi: 'तकनीकी विवरण', en: 'Technical facts' },
  factSize: { hi: 'नाप', en: 'Size' },
  factBars: { hi: 'सरिया', en: 'Bars' },
  factMaterial: { hi: 'सामान', en: 'Material' },
  factCircuit: { hi: 'सर्किट', en: 'Circuit' },
  factPipe: { hi: 'पाइप', en: 'Pipe' },
  factNote: { hi: 'जाँच', en: 'Test / note' },
} as const;

export const PLANNED_DAY_LABELS = {
  missed: { hi: 'छूटा हुआ', en: 'Missed' },
  today: { hi: 'आज', en: 'Today' },
  tomorrow: { hi: 'कल', en: 'Tomorrow' },
  later: { hi: 'आगे', en: 'Later' },
} as const;
