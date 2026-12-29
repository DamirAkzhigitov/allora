import { IconBuildingStore, IconExternalLink } from '@tabler/icons-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { webUrl, type Offer } from '../../api/catalog.ts'
import { OfferPrice } from './OfferPrice.tsx'
import { saleEndText } from './priceText.ts'
import './StoreOffers.css'

function StoreLogo({ store }: { store: Offer['store'] }) {
  const src = webUrl(store?.logo)
  const [failedSrc, setFailedSrc] = useState('')
  const image = useRef<HTMLImageElement>(null)

  // On a page from the server a logo can fail before React listens. Setting the
  // address again repeats the event.
  useEffect(() => {
    if (image.current?.complete) image.current.src = src
  }, [src])

  // The name is next to the logo, so screen readers skip this part
  return (
    <span className="store-offer-logo" aria-hidden="true">
      {!store ? (
        <IconBuildingStore size={20} stroke={1.7} />
      ) : src && failedSrc !== src ? (
        <img
          ref={image}
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        store.name.trim().charAt(0).toUpperCase()
      )}
    </span>
  )
}

function StorePrice({
  offer,
  loadedAt
}: {
  offer: Offer
  loadedAt: number | undefined
}) {
  const until = offer.oldPrice ? saleEndText(offer.saleEndsAt, loadedAt) : null
  return (
    <span className="store-offer-price">
      <span className="store-offer-amounts">
        <OfferPrice
          price={offer.price}
          currency={offer.currency}
          oldPrice={offer.oldPrice}
        />
      </span>
      {until ? (
        <>
          {' '}
          <span className="store-offer-until">{until}</span>
        </>
      ) : null}
    </span>
  )
}

/**
 * The stores that have a product, in the order the API gives: cheapest first.
 * Used on the product page and on category cards.
 */
export function StoreOffers({
  offers,
  loadedAt,
  label,
  note,
  onStoreClick
}: {
  offers: Offer[]
  /** When the offers were loaded, for the end date of a discount. */
  loadedAt?: number
  /** Names the list for screen readers. */
  label: string
  /** Text below the list that applies to every store in it. */
  note?: ReactNode
  /** Runs when a shopper opens a store. The link opens as usual. */
  onStoreClick?: (offer: Offer) => void
}) {
  return (
    <div className="store-offers">
      {/* Safari drops the list role when the bullets are hidden */}
      <ul role="list" aria-label={label}>
        {offers.map((offer, index) => {
          const href = webUrl(offer.url)
          const row = (
            <>
              <StoreLogo store={offer.store} />
              <span className="store-offer-name">
                {offer.store?.name ?? 'Store in Cyprus'}
              </span>{' '}
              <StorePrice offer={offer} loadedAt={loadedAt} />
            </>
          )
          return (
            <li key={index}>
              {href ? (
                <a
                  className="store-offer"
                  href={href}
                  target="_blank"
                  // Not noreferrer: the store may see that we sent the visitor
                  rel="noopener"
                  onClick={() => onStoreClick?.(offer)}
                  // The middle button opens a tab without a click event
                  onAuxClick={(event) => {
                    if (event.button === 1) onStoreClick?.(offer)
                  }}
                >
                  {row}
                  <IconExternalLink
                    size={16}
                    stroke={1.8}
                    aria-hidden="true"
                  />{' '}
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ) : (
                <div className="store-offer">{row}</div>
              )}
            </li>
          )
        })}
      </ul>
      {note ? <p className="store-offers-note">{note}</p> : null}
    </div>
  )
}
