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

const HOUR = 60 * 60 * 1000

const SALE_DAY = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  // Named, so that the server and the browser write the same day
  timeZone: 'Europe/Nicosia'
})

/**
 * "until 10 January", or null when the store gave no end. The API sends the first
 * moment the discount no longer holds, often midnight. Anything that ends before
 * 3 a.m. in Cyprus is named after the day before, the last full day.
 */
export function saleEndText(saleEndsAt: string | null | undefined) {
  const end = Date.parse(saleEndsAt ?? '')
  return Number.isNaN(end) ? null : `until ${SALE_DAY.format(end - 3 * HOUR)}`
}
