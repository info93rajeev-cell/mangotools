const TEN_K = 10_000n;

export function toScaled4(raw: string): bigint {
  const s = raw.trim();
  const neg = s.startsWith('-');
  const abs = neg ? s.slice(1) : s;
  const [whole = '0', frac = ''] = abs.split('.');
  const padded = `${frac}0000`.slice(0, 4);
  const mag = BigInt(whole || '0') * TEN_K + BigInt(padded);
  return neg ? -mag : mag;
}

export function mulScaled4(a: string, b: string): bigint {
  const prod = toScaled4(a) * toScaled4(b);
  const neg = prod < 0n;
  const abs = neg ? -prod : prod;
  const rounded = (abs + TEN_K / 2n) / TEN_K;
  return neg ? -rounded : rounded;
}

export function formatPaiseFromScaled4(scaled4: bigint): string {
  const neg = scaled4 < 0n;
  const abs = neg ? -scaled4 : scaled4;
  const paise = (abs + 50n) / 100n;
  const whole = paise / 100n;
  const cents = String(paise % 100n).padStart(2, '0');
  return `${neg && paise > 0n ? '-' : ''}${whole}.${cents}`;
}

export function formatDecimalTrimmed(scaled4: bigint): string {
  const neg = scaled4 < 0n;
  const abs = neg ? -scaled4 : scaled4;
  const whole = abs / TEN_K;
  const frac = String(abs % TEN_K)
    .padStart(4, '0')
    .replace(/0+$/, '');
  const prefix = neg && abs > 0n ? '-' : '';
  return frac ? `${prefix}${whole}.${frac}` : `${prefix}${whole}`;
}

export function isNegativeAmount(raw: string): boolean {
  return raw.trim().startsWith('-') && toScaled4(raw) < 0n;
}

export function absDecimalText(raw: string): string {
  return raw.trim().startsWith('-') ? raw.trim().slice(1) : raw.trim();
}
