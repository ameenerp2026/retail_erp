/** ₹1,05,932.20 */
export const formatRupees = (value: number, symbol = '₹') =>
  `${symbol}${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
