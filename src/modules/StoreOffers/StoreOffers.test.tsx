// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeAnonymousOffer, makeOffer } from '../../test/catalogData.ts'
import { formatPrice, saleEndText, storeCountText } from './priceText.ts'
import { StoreOffers } from './StoreOffers.tsx'

afterEach(cleanup)

const offer = makeOffer('A', '199.00')

function logo() {
  return document.querySelector<HTMLElement>('.store-offer-logo')!
}

describe('StoreOffers', () => {
  it('opens the store in a new tab and reports the click', async () => {
    const onStoreClick = vi.fn()
    render(
      <StoreOffers
        offers={[offer]}
        label="Stores"
        onStoreClick={onStoreClick}
      />
    )
    const link = screen.getByRole<HTMLAnchorElement>('link', {
      name: 'Demo Store A 199.00 € (opens in a new tab)'
    })
    expect(link.href).toBe('https://demo-store-a.test/products/1')
    expect(link.target).toBe('_blank')
    expect(link.rel).toBe('noopener')

    link.focus()
    // jsdom does not open tabs, so this only runs the click handler
    await userEvent.keyboard('{Enter}')
    expect(onStoreClick).toHaveBeenCalledExactlyOnceWith(offer)
  })

  it('shows a store that has not agreed without name, logo or link', () => {
    render(<StoreOffers offers={[makeAnonymousOffer('5.00')]} label="Stores" />)
    expect(screen.getByRole('listitem').textContent).toBe(
      'Store in Cyprus 5.00 €'
    )
    expect(screen.queryByRole('link')).toBeNull()
    expect(document.querySelector('img')).toBeNull()
  })

  it('shows an initial when the logo is missing or does not load', () => {
    const { rerender } = render(<StoreOffers offers={[offer]} label="Stores" />)
    const picture = logo().querySelector('img')!
    expect(picture.src).toBe('https://demo-store-a.test/logo.svg')
    fireEvent.error(picture)
    expect(logo().textContent).toBe('D')

    const noLogo = { ...offer, store: { name: ' other', logo: null } }
    rerender(<StoreOffers offers={[noLogo]} label="Stores" />)
    expect(logo().querySelector('img')).toBeNull()
    expect(logo().textContent).toBe('O')
  })

  it.each(['javascript:alert(1)', 'data:image/svg+xml,<svg/>', '//a.test/b'])(
    'does not use %j as a link or a logo',
    (address) => {
      const odd = {
        ...offer,
        url: address,
        store: { name: 'A', logo: address }
      }
      render(<StoreOffers offers={[odd]} label="Stores" />)
      expect(screen.queryByRole('link')).toBeNull()
      expect(document.querySelector('img')).toBeNull()
    }
  )

  it('crosses out the old price and says which price is which', () => {
    const discounted = makeOffer('A', '80.00', {
      oldPrice: '100.00',
      saleEndsAt: '2027-01-10T22:00:00Z'
    })
    render(
      <StoreOffers
        offers={[discounted]}
        loadedAt={Date.parse('2027-01-02T12:00:00Z')}
        label="Stores"
      />
    )
    expect(screen.getByRole('link').textContent).toBe(
      'Demo Store A Old price 100.00 € New price 80.00 € until 10 January (opens in a new tab)'
    )
    expect(document.querySelector('del')!.textContent).toBe('100.00 €')
    expect(document.querySelector('strong')!.textContent).toBe('80.00 €')
  })

  it('shows no discount words without an old price', () => {
    const plain = makeOffer('A', '80.00', {
      saleEndsAt: '2027-01-10T22:00:00Z'
    })
    render(<StoreOffers offers={[plain]} label="Stores" />)
    expect(screen.getByRole('listitem').textContent).not.toMatch(/price|until/)
    expect(document.querySelector('del')).toBeNull()
  })

  it('has room for a note below the list', () => {
    render(<StoreOffers offers={[offer]} label="Stores" note="A note." />)
    expect(screen.getByText('A note.')).toBeTruthy()
  })
})

describe('price text', () => {
  it.each([
    // Midnight in Cyprus, in winter and in summer
    ['2027-01-10T22:00:00Z', 'until 10 January'],
    ['2027-07-10T21:00:00Z', 'until 10 July'],
    // A date without a time ends at midnight UTC, "23:59" a minute before
    ['2027-02-01T00:00:00Z', 'until 31 January'],
    ['2027-01-15T21:59:00Z', 'until 15 January'],
    ['2027-01-15T12:00:00Z', 'until 15 January']
  ])('names the last day of a discount ending at %s', (end, text) => {
    expect(saleEndText(end, Date.parse('2027-01-02T12:00:00Z'))).toBe(text)
  })

  it.each([
    // Still 2026 in Cyprus, a second later 2027
    ['2026-12-31T21:59:59Z', '2027-01-10T22:00:00Z', 'until 10 January 2027'],
    ['2026-12-31T22:00:00Z', '2027-01-10T22:00:00Z', 'until 10 January'],
    // The last day of the year ends in the next one
    ['2026-12-29T08:00:00Z', '2026-12-31T22:00:00Z', 'until 31 December'],
    ['2026-12-29T08:00:00Z', '2027-12-31T21:59:00Z', 'until 31 December 2027']
  ])('loaded at %s, a discount ending at %s says %j', (loaded, end, text) => {
    expect(saleEndText(end, Date.parse(loaded))).toBe(text)
  })

  it('has no end text without an end', () => {
    for (const end of [null, undefined, '', 'soon'])
      expect(saleEndText(end)).toBeNull()
  })

  it('writes euro as a sign and other currencies as a code', () => {
    expect(formatPrice('199.00', 'EUR')).toBe('199.00 €')
    expect(formatPrice('199.00', 'GBP')).toBe('199.00 GBP')
    expect(formatPrice('199.00', null)).toBe('199.00')
  })

  it('counts stores', () => {
    expect(storeCountText(1)).toBe('1 store')
    expect(storeCountText(3)).toBe('3 stores')
  })
})
