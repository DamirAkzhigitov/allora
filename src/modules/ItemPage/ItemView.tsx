import { IconArrowRight } from '@tabler/icons-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { isNotFoundError, webUrl } from '../../api/catalog.ts'
import {
  useGetCategoryFiltersQuery,
  useGetItemQuery
} from '../../api/catalogApi.ts'
import { countFindDeal, countStoreClick } from '../../api/counts.ts'
import { loadErrorMessage } from '../../api/errors.ts'
import { itemSpecs } from '../CategoryPage/itemFormat.ts'
import { categories } from '../Home/categories.ts'
import { OfferPrice } from '../StoreOffers/OfferPrice.tsx'
import {
  ORDER_NOTE,
  PRICE_NOTE,
  saleEndText,
  storeCountText
} from '../StoreOffers/priceText.ts'
import { StoreOffers } from '../StoreOffers/StoreOffers.tsx'
import { useCountShown } from '../StoreOffers/useCountShown.ts'
import { findDealUrl } from './findDeal.ts'
import './ItemView.css'

function ItemMedia({ src, alt }: { src: string; alt: string }) {
  const [failedSrc, setFailedSrc] = useState('')
  if (!src || failedSrc === src) return null

  return (
    <div className="item-media">
      <img src={src} alt={alt} onError={() => setFailedSrc(src)} />
    </div>
  )
}

export function ItemView() {
  const { categoryId = '', itemId = '' } = useParams()
  const category = categories.find((entry) => entry.id === categoryId)
  const {
    data: item,
    error,
    fulfilledTimeStamp: loadedAt,
    isError,
    isLoading,
    isUninitialized
  } = useGetItemQuery(
    { categoryId: category?.id ?? '', itemId },
    { skip: !category }
  )
  // Only the filters know the labels and units of specs. They are here already when
  // the page comes from the server or the shopper comes from the category.
  const hasSpecs = Boolean(item && Object.keys(item.specs).length > 0)
  const { data: filters } = useGetCategoryFiltersQuery(category?.id ?? '', {
    skip: !category || !hasSpecs
  })
  useCountShown(item)

  if (!category) {
    return (
      <main className="page">
        <p className="page-missing">Item not found.</p>
        <p>
          <Link className="page-back" to="/">
            All categories
          </Link>
        </p>
      </main>
    )
  }

  if (!item) {
    const message = isError
      ? isNotFoundError(error)
        ? 'Item not found.'
        : loadErrorMessage(error, 'Item could not be loaded.')
      : isLoading || isUninitialized
        ? 'Loading item…'
        : 'Item not found.'
    return (
      <main className="page">
        <p className="page-missing">{message}</p>
        <p>
          <Link className="page-back" to={`/categories/${category.id}`}>
            {category.title}
          </Link>
        </p>
      </main>
    )
  }

  const saleEnd = item.fromOldPrice
    ? saleEndText(item.fromSaleEndsAt, loadedAt)
    : null

  return (
    <main className="page">
      <Link className="page-back" to={`/categories/${category.id}`}>
        {category.title}
      </Link>
      <ItemMedia src={webUrl(item.image)} alt={item.title} />
      <header className="page-header">
        <h1>{item.title}</h1>
        {item.brand ? <p>{item.brand}</p> : null}
        {item.detail ? <p>{item.detail}</p> : null}
      </header>
      <section className="item-stores" aria-labelledby="item-stores-title">
        <h2 id="item-stores-title">
          {item.fromPrice ? (
            <>
              From{' '}
              <OfferPrice
                price={item.fromPrice}
                currency={item.fromCurrency}
                oldPrice={item.fromOldPrice}
              />{' '}
              <span className="item-stores-count">
                · {storeCountText(item.storeCount)}
              </span>
            </>
          ) : (
            'Not in stock right now'
          )}
        </h2>
        {saleEnd ? (
          <p className="item-stores-until">Discount {saleEnd}</p>
        ) : null}
        {item.offers.length > 0 ? (
          <>
            <p className="item-stores-order">{ORDER_NOTE}</p>
            <StoreOffers
              offers={item.offers}
              loadedAt={loadedAt}
              label="Stores that have this product"
              note={`${PRICE_NOTE} Marketplace does not sell this product, and the prices shown are indicative.`}
              onStoreClick={(offer) => countStoreClick(item, offer)}
            />
          </>
        ) : null}
        {item.hasStoreLink ? null : (
          <a
            className="find-deal"
            href={findDealUrl(item)}
            target="_blank"
            rel="noopener noreferrer"
            {...countFindDeal(item)}
          >
            Find deal
            <IconArrowRight size={16} stroke={2} aria-hidden="true" />
          </a>
        )}
        {item.offers.length > 0 ? null : (
          <p>Marketplace does not sell this product.</p>
        )}
      </section>
      {hasSpecs ? (
        <ul className="page-list">
          {itemSpecs(item, filters).map(({ key, label, value }) => (
            <li key={key}>
              <h2>{label}</h2>
              <p>{value}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </main>
  )
}
