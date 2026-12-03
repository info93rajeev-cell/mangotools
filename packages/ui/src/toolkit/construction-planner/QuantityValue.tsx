import { formatQuantity } from './quantityFormat.ts';

export function QuantityValue({ value, decimals = 3 }: { value: string; decimals?: number }) {
  return (
    <span data-value={value} title={value}>
      {formatQuantity(value, decimals)}
    </span>
  );
}
