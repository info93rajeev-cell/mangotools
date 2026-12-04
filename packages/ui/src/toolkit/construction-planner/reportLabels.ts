import { memberStrings } from './memberStrings.ts';
import { reportStrings as t } from './reportStrings.ts';

function humanizeKey(key: string): string {
  const words = key
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b[A-Z](?=[a-z])/g, (letter) => letter.toLowerCase())
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function shapeDimensionLabel(key: string): string {
  const label = Object.hasOwn(t.shapeDimensionLabels, key)
    ? t.shapeDimensionLabels[key as keyof typeof t.shapeDimensionLabels]
    : humanizeKey(key);
  return t.shapeDimensionUnit.replace('{dimension}', label);
}

export function memberInputLabel(key: string): string {
  if (key === 'memberType') return memberStrings.type;
  if (key === 'cuttingMethod') return memberStrings.method;
  if (key === 'is2502KFactor') return memberStrings.factor;
  return Object.hasOwn(memberStrings, key)
    ? memberStrings[key as keyof typeof memberStrings]
    : humanizeKey(key);
}

export function cuttingMethodName(label: string): string {
  return label.replace(/^Method:\s*/u, '');
}
