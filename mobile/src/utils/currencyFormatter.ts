/**
 * Formats amount into standard cricket auction currency representation:
 * ₹50,000 -> "₹50 K" or "₹50,000"
 * ₹2,000,000 -> "₹20 L"
 * ₹150,000,000 -> "₹15.00 Cr"
 */
export const formatCurrency = (
  amount?: number | null,
  options?: { compact?: boolean; symbol?: boolean }
): string => {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return '₹0';
  }

  const symbol = options?.symbol !== false ? '₹' : '';
  const isCompact = options?.compact ?? true;

  if (!isCompact) {
    return `${symbol}${amount.toLocaleString('en-IN')}`;
  }

  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (abs >= 10000000) {
    const cr = abs / 10000000;
    const formatted = cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(2);
    return `${sign}${symbol}${formatted} Cr`;
  }

  if (abs >= 100000) {
    const lk = abs / 100000;
    const formatted = lk % 1 === 0 ? lk.toFixed(0) : lk.toFixed(2);
    return `${sign}${symbol}${formatted} L`;
  }

  if (abs >= 1000) {
    const k = abs / 1000;
    const formatted = k % 1 === 0 ? k.toFixed(0) : k.toFixed(1);
    return `${sign}${symbol}${formatted} K`;
  }

  return `${sign}${symbol}${abs.toLocaleString('en-IN')}`;
};

export const formatFullCurrency = (amount?: number | null): string => {
  return formatCurrency(amount, { compact: false, symbol: true });
};
