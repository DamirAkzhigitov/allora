/** Shown wherever store prices are listed, and on the pages that explain them. */
export const PRICE_NOTE =
  'Prices include VAT. Delivery and installation are handled by the store and may cost extra.'

/** How every list of stores is ordered. */
export const ORDER_NOTE =
  'Stores are listed by price, lowest first. No store pays for its place.'

export function formatPrice(price: string, currency: string | null) {
  return `${price} ${currency === 'EUR' ? '€' : (currency ?? '')}`.trim()
}

export function storeCountText(count: number) {
  return count === 1 ? '1 store' : `${count} stores`
}
