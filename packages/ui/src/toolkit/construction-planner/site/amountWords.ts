import { plainNumber } from './moneyInput.ts';
import type { SiteLanguage } from './siteStrings.ts';

const CRORE = 10_000_000n;
const LAKH = 100_000n;
const THOUSAND = 1_000n;

/** Hindi letters with a dot below can be typed in two ways, so both sides are brought to one form. */
const plain = (word: string) => word.normalize('NFC').toLowerCase().replace(/\.$/, '');

const UNITS = new Map(
  (
    [
      [CRORE, ['करोड़', 'करोड', 'crore', 'crores', 'cr']],
      [LAKH, ['लाख', 'lakh', 'lakhs', 'lac', 'lacs', 'l']],
      [THOUSAND, ['हज़ार', 'हजार', 'thousand', 'thousands', 'k']],
    ] as const
  ).flatMap(([unit, names]) => names.map((name) => [plain(name), unit] as const)),
);

/** Paise of "30.5" times the unit, or null for something that is not a number. */
function paiseOf(number: string, unit: bigint): bigint | null {
  const match = /^(\d{1,12})(?:\.(\d{1,4}))?$/.exec(plainNumber(number));
  if (!match) return null;
  const scaled = BigInt((match[1] ?? '0') + (match[2] ?? '').padEnd(4, '0'));
  return (scaled * unit) / 100n;
}

function asRupees(paise: bigint): string {
  const rest = paise % 100n;
  const whole = String(paise / 100n);
  return rest ? `${whole}.${String(rest).padStart(2, '0')}` : whole;
}

/**
 * An amount as people say it: "30 लाख", "1 करोड़ 20 लाख", "1.5 crore" and "₹30,00,000" all give
 * the plain number in rupees. Anything else comes back as it was typed, so the check refuses it.
 */
export function spokenAmount(typed: string): string {
  const words =
    typed
      .replace(/[₹]/g, ' ')
      .trim()
      .match(/[\d०-९.,]+|[^\s\d०-९.,]+\.?/g) ?? [];
  if (words.length < 2) return plainNumber(typed);
  let total = 0n;
  for (let i = 0; i < words.length; i += 2) {
    const word = words[i + 1];
    const unit = word === undefined ? 1n : UNITS.get(plain(word));
    const part = unit === undefined ? null : paiseOf(words[i] ?? '', unit);
    if (part === null) return plainNumber(typed);
    total += part;
  }
  return asRupees(total);
}

/** "30 लाख रुपये" beside the number, so a missing or extra zero is seen at once. */
export function amountInWords(amount: string, lang: SiteLanguage): string {
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(amount)) return '';
  let left = BigInt(amount.split('.')[0] ?? '0');
  const names =
    lang === 'hi' ? ['करोड़', 'लाख', 'हज़ार', 'रुपये'] : ['crore', 'lakh', 'thousand', 'rupees'];
  const parts: string[] = [];
  for (const [i, unit] of [CRORE, LAKH, THOUSAND].entries()) {
    if (left >= unit) parts.push(`${left / unit} ${names[i]}`);
    left %= unit;
  }
  if (left > 0n || !parts.length) parts.push(String(left));
  return `${parts.join(' ')} ${names[3]}`;
}
