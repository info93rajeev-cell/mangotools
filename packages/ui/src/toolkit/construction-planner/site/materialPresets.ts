/** Items offered as buttons, each with the unit it is bought in. */
export interface MaterialPreset {
  id: string;
  unit: string;
}

/** Civil items also carry the words for a local rate in the first budget. */
export interface CivilPreset extends MaterialPreset {
  id: 'cement' | 'steel' | 'sand' | 'aggregate' | 'bricks';
  rateUnitLabel: { hi: string; en: string };
}

export const CIVIL_PRESETS: readonly CivilPreset[] = [
  { id: 'cement', unit: 'bag', rateUnitLabel: { hi: 'बोरी (50 kg)', en: '50 kg bag' } },
  { id: 'steel', unit: 'kg', rateUnitLabel: { hi: 'किलो (kg)', en: 'kg' } },
  { id: 'sand', unit: 'cft', rateUnitLabel: { hi: 'घन फुट (cft)', en: 'cft' } },
  { id: 'aggregate', unit: 'cft', rateUnitLabel: { hi: 'घन फुट (cft)', en: 'cft' } },
  { id: 'bricks', unit: 'nos', rateUnitLabel: { hi: 'नग (ईंट)', en: 'brick' } },
];

export const ELECTRICAL_PRESETS: readonly MaterialPreset[] = [
  { id: 'wire 1.5 sq mm', unit: 'coil' },
  { id: 'wire 2.5 sq mm', unit: 'coil' },
  { id: 'wire 4 sq mm', unit: 'coil' },
  { id: 'conduit pipe 25 mm', unit: 'metre' },
  { id: 'switch box', unit: 'nos' },
  { id: 'mcb', unit: 'nos' },
  { id: 'rccb', unit: 'nos' },
  { id: 'distribution board', unit: 'nos' },
];

export const PLUMBING_PRESETS: readonly MaterialPreset[] = [
  { id: 'cpvc water pipe', unit: 'metre' },
  { id: 'swr drain pipe', unit: 'metre' },
  { id: 'upvc pipe', unit: 'metre' },
  { id: 'pipe fittings', unit: 'nos' },
  { id: 'valve', unit: 'nos' },
  { id: 'floor trap', unit: 'nos' },
  { id: 'solvent cement', unit: 'litre' },
  { id: 'wc and basin set', unit: 'set' },
  { id: 'water tank', unit: 'nos' },
];

export const MATERIAL_PRESETS = [...CIVIL_PRESETS, ...ELECTRICAL_PRESETS, ...PLUMBING_PRESETS];

export const presetFor = (name: string) =>
  MATERIAL_PRESETS.find((preset) => preset.id === name.trim().toLowerCase());
