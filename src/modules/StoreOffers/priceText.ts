export function formatPrice(price: string, currency: string | null) {
  return `${price} ${currency === 'EUR' ? '€' : (currency ?? '')}`.trim()
}

export function storeCountText(count: number) {
  return count === 1 ? '1 store' : `${count} stores`
}
