// Amount without currency, which the translations carry
export function formatCents(cents: number): string {
  return (cents / 100).toFixed(2)
}
