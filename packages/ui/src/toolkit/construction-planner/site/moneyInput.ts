const DEVANAGARI_ZERO = 0x0966;
const GROUPED = /^\d{1,3}(?:,\d{2,3})*,\d{3}(?:\.\d+)?$/;

/**
 * What a person types, as the plain number the project stores: "₹1,00,000" and "१०००" both work.
 * A comma that is not in a thousands place, such as "1,5", is left in so the check refuses it.
 */
export function plainNumber(typed: string): string {
  const digits = typed
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - DEVANAGARI_ZERO))
    .replace(/[₹\s]/g, '');
  return GROUPED.test(digits) ? digits.replaceAll(',', '') : digits;
}
