// Stripe prices are all in euros
export function formatPrice(cents: number, lang: string, decimals = 2): string {
  return new Intl.NumberFormat(lang, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}
