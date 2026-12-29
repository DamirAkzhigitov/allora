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

function cyprusDate(options: Intl.DateTimeFormatOptions) {
  // The time zone is named, so that the server and the browser write the same day
  return new Intl.DateTimeFormat('en-GB', {
    ...options,
    timeZone: 'Europe/Nicosia'
  })
}

const YEAR = cyprusDate({ year: 'numeric' })
const DAY = cyprusDate({ day: 'numeric', month: 'long' })
const DAY_AND_YEAR = cyprusDate({
  day: 'numeric',
  month: 'long',
  year: 'numeric'
})

/**
 * "until 10 January", with the year when it is not the current one, or null when
 * the store gave no end. The API sends the first moment the discount no longer
 * holds, often midnight. Anything that ends before 3 a.m. in Cyprus is named after
 * the day before, the last full day.
 *
 * `loadedAt` is when the price was loaded. It comes to the browser with the page, so
 * a clock that is wrong or already in the new year cannot change the server's text.
 */
export function saleEndText(
  saleEndsAt: string | null | undefined,
  loadedAt = Date.now()
) {
  const end = Date.parse(saleEndsAt ?? '')
  if (Number.isNaN(end)) return null
  const lastDay = end - 3 * HOUR
  const thisYear = YEAR.format(lastDay) === YEAR.format(loadedAt)
  return `until ${(thisYear ? DAY : DAY_AND_YEAR).format(lastDay)}`
}
