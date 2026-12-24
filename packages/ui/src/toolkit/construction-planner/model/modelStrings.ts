import type { BuildPart, BuildPartKind, BuildTrade } from '@mangotools/runtime';
import type { BiText, SiteLanguage } from '../site/siteStrings.ts';
import { ROOF_ID } from './roomPlaces.ts';

export { modelStepLabel } from './stepLabels.ts';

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
export function isRoofLevel(level: number, parts: readonly BuildPart[]): boolean {
  const here = parts.filter((p) => p.level === level && p.schematic);
  if (here.some((p) => p.roomIds.includes(ROOF_ID))) return true;
  // Work in a typed room makes it a floor to live on, even with no walls drawn yet.
  if (here.length) return false;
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
  waste: { hi: 'निकासी पाइप', en: 'Waste pipe' },
  soil: { hi: 'मल पाइप (soil)', en: 'Soil pipe' },
  vent: { hi: 'हवा का पाइप (वेंट)', en: 'Air pipe (vent)' },
  rainwater: { hi: 'बारिश का पाइप', en: 'Rainwater pipe' },
  tank: { hi: 'पानी की टंकी', en: 'Water tank' },
  sump: { hi: 'ज़मीन के नीचे की टंकी', en: 'Underground water tank' },
  pump: { hi: 'पानी की मोटर', en: 'Water pump' },
  chamber: { hi: 'चैंबर', en: 'Drain chamber' },
  'sewer-line': { hi: 'सीवर लाइन', en: 'Sewer line' },
  'septic-tank': { hi: 'सेप्टिक टंकी', en: 'Septic tank' },
};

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
    hi: 'ड्रॉइंग खोलें और “हिस्से ढूँढें” दबाएँ। ड्रॉइंग न हो तो नीचे कमरे खुद जोड़ें और उनका बिजली-पानी का काम चुनें।',
    en: 'Open a drawing and press “Find parts”. No drawing? Add rooms yourself below and choose their electrical and plumbing work.',
  },
  openDrawingsBtn: { hi: 'ड्रॉइंग खोलें', en: 'Open drawings' },
  noPositionsNotice: {
    hi: 'इन हिस्सों की 3D जगह अभी तय नहीं है, इसलिए सूची दिखाई है। काम यहीं दर्ज कर सकते हैं।',
    en: 'These parts have no 3D position yet, so the list is shown. You can record work here.',
  },
  somePositionsMissing: {
    hi: 'कुछ हिस्सों की तस्वीर नहीं है। वे “सूची” में दिखेंगे।',
    en: 'Some parts have no picture. Find them under “List”.',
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
  legendSoil: { hi: 'मल', en: 'Soil' },
  legendVent: { hi: 'हवा', en: 'Air' },
  legendRain: { hi: 'बारिश', en: 'Rain' },
  legendTank: { hi: 'टंकी', en: 'Tank' },
  nextPrefix: { hi: 'अगला: ', en: 'Next: ' },
  dateWrong: {
    hi: 'तारीख़ पिछले कदम से पहले या आज के बाद की नहीं हो सकती।',
    en: 'The date cannot be before the last step or after today.',
  },
  specHeading: { hi: 'साइज़ और सामान', en: 'Size and material' },
} as const;

export const PLANNED_DAY_LABELS = {
  missed: { hi: 'छूटा हुआ', en: 'Missed' },
  today: { hi: 'आज', en: 'Today' },
  tomorrow: { hi: 'कल', en: 'Tomorrow' },
  later: { hi: 'आगे', en: 'Later' },
} as const;
