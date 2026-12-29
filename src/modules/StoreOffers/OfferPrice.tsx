import { formatPrice } from './priceText.ts'
import './OfferPrice.css'

/**
 * What a shopper pays and, during a store's discount, its old price crossed out
 * before it. The hidden words say which is which without the styling.
 */
export function OfferPrice({
  price,
  currency,
  oldPrice
}: {
  price: string
  currency: string | null
  /** Only the API decides whether a discount still runs. */
  oldPrice?: string | null
}) {
  const current = <strong>{formatPrice(price, currency)}</strong>
  if (!oldPrice) return current

  return (
    <>
      <span className="sr-only">Old price</span>{' '}
      <del className="old-price">{formatPrice(oldPrice, currency)}</del>{' '}
      <span className="sr-only">New price</span> {current}
    </>
  )
}
