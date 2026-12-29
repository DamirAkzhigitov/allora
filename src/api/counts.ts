import type { MouseEvent } from 'react'
import type { Item, Offer } from './catalog.ts'

type Product = Pick<Item, 'id' | 'categoryId'>

const storageKey = 'counting'

/** Forgotten when the page is reloaded or closed. Nothing is kept in the browser. */
const sent = new Set<string>()

export function countingIsOff() {
  try {
    return localStorage.getItem(storageKey) === 'off'
  } catch {
    return false
  }
}

export function setCountingOff(off: boolean) {
  try {
    if (off) localStorage.setItem(storageKey, 'off')
    else localStorage.removeItem(storageKey)
  } catch {
    // The browser keeps nothing for this site. The switch then stays off.
  }
}

/**
 * Tells the server that something happened, once per visit. The browser sends a
 * beacon on its own time, also after the shopper has left the page.
 */
function count(event: string, product: Product, offer?: string) {
  if (navigator.webdriver || countingIsOff()) return
  const body = JSON.stringify({
    event,
    category: product.categoryId,
    item: product.id,
    offer
  })
  if (sent.has(body)) return
  if (navigator.sendBeacon?.('/api/counts/', body)) sent.add(body)
}

/** The list of stores of a product was on the screen. */
export function countShown(product: Product) {
  count('shown', product)
}

export function countStoreClick(product: Product, offer: Offer) {
  if (offer.ref) count('click', product, offer.ref)
}

/** Handlers for a Find deal link. The middle button opens a tab without a click event. */
export function countFindDeal(product: Product) {
  return {
    onClick: () => count('find_deal', product),
    onAuxClick: (event: MouseEvent) => {
      if (event.button === 1) count('find_deal', product)
    }
  }
}
