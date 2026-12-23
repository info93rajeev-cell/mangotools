import { formatQuantity } from './quantityFormat.ts';
import { formatIndianNumber } from './site/siteFormat.ts';

export function QuantityValue({
  value,
  decimals = 3,
  grouped = false,
}: {
  value: string;
  decimals?: number;
  /** Indian commas, for reading on screen. */
  grouped?: boolean;
}) {
  const shown = formatQuantity(value, decimals);
  return (
    <span data-value={value} title={value}>
      {grouped ? formatIndianNumber(shown) : shown}
    </span>
  );
}
