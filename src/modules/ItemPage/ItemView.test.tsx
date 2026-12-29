// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  makeAnonymousOffer,
  makeItem,
  makeOffer
} from '../../test/catalogData.ts'
import { serverError, tooManyRequests } from '../../test/fakeCatalog.ts'
import { renderApp } from '../../test/renderApp.tsx'

const url = '/categories/tv/items/beam-one'
const path = '/api/categories/tv/items/beam-one/'
const filtersPath = '/api/categories/tv/filters/'

function backLink(name: string) {
  return screen.getByRole('link', { name }).getAttribute('href')
}

describe('ItemView', () => {
  it('shows the product with its specs and prices', async () => {
    const { catalog } = renderApp(url, {
      items: [
        makeItem({
          specs: { brightness_lumens: 3000, portable: true },
          offers: [
            makeOffer('A', '199.00'),
            makeAnonymousOffer('205.00'),
            makeOffer('B', '249.50')
          ]
        })
      ]
    })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Beam One' })
    ).toBeTruthy()
    expect(screen.getByText('Testbrand')).toBeTruthy()
    expect(screen.getByText('A small test projector')).toBeTruthy()
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'From 199.00 € · 3 stores'
      })
    ).toBeTruthy()
    const stores = screen.getByRole('list', {
      name: 'Stores that have this product'
    })
    expect(
      within(stores)
        .getAllByRole('listitem')
        .map((row) => row.textContent)
    ).toEqual([
      'Demo Store A 199.00 € (opens in a new tab)',
      'Store in Cyprus 205.00 €',
      'Demo Store B 249.50 € (opens in a new tab)'
    ])
    expect(screen.queryByRole('link', { name: 'Find deal' })).toBeNull()
    expect(
      screen.getByText(
        'Stores are listed by price, lowest first. No store pays for its place.'
      )
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Prices include VAT. Delivery and installation are handled by the store and may cost extra. Marketplace does not sell this product, and the prices shown are indicative.'
      )
    ).toBeTruthy()
    const specs = screen.getAllByRole('listitem').slice(3)
    expect(specs.map((row) => row.textContent)).toEqual([
      'Brightness3000 lm',
      'PortableYes'
    ])
    expect(backLink('TV & video')).toBe('/categories/tv')
    expect(document.title).toBe('Beam One | Marketplace')
    expect(catalog.requests).toEqual([path, filtersPath])
  })

  it('writes spec names readably when the filters do not load', async () => {
    renderApp(url, {
      items: [makeItem({ specs: { screen_in: 55, hdmi_ports: 3 } })],
      replies: { [filtersPath]: serverError }
    })
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Screen in' })
    ).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Hdmi ports' })).toBeTruthy()
  })

  it('does not load the filters for a product without specs', async () => {
    const { catalog } = renderApp(url, { items: [makeItem({ specs: {} })] })
    await screen.findByRole('heading', { level: 1, name: 'Beam One' })
    expect(catalog.requests).toEqual([path])
  })

  it('uses the filters of the category page the shopper came from', async () => {
    const { catalog, user } = renderApp('/categories/tv', {
      items: [makeItem()]
    })
    await user.click(await screen.findByRole('link', { name: 'Beam One' }))
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Brightness' })
    ).toBeTruthy()
    expect(
      catalog.requests.filter((request) => request === filtersPath)
    ).toHaveLength(1)
  })

  it('shows the old price in the heading while a discount runs', async () => {
    renderApp(url, {
      items: [
        makeItem({
          offers: [
            makeOffer('A', '80.00', {
              oldPrice: '100.00',
              saleEndsAt: '2098-01-10T22:00:00Z'
            })
          ]
        })
      ]
    })
    const heading = await screen.findByRole('heading', {
      level: 2,
      name: /^From/
    })
    expect(heading.textContent).toBe(
      'From Old price 100.00 € New price 80.00 € · 1 store'
    )
    expect(screen.getByText('Discount until 10 January 2098')).toBeTruthy()
    // The list below keeps both the old price and the note about VAT
    expect(document.querySelector('.store-offers del')!.textContent).toBe(
      '100.00 €'
    )
    expect(document.querySelector('.store-offers-note')!.textContent).toMatch(
      /^Prices include VAT\./
    )
  })

  it('opens a search from Find deal when no store can be opened', async () => {
    renderApp(url, {
      items: [makeItem({ offers: [makeAnonymousOffer('199.00')] })]
    })
    const link = await screen.findByRole<HTMLAnchorElement>('link', {
      name: 'Find deal'
    })
    const target = new URL(link.href)
    expect(target.origin).toBe('https://www.google.com')
    expect(target.searchParams.get('q')).toBe('Testbrand Beam One Cyprus')
    expect(link.target).toBe('_blank')
    expect(link.rel).toContain('noopener')
  })

  it('says when no store has the product in stock', async () => {
    renderApp(url, { items: [makeItem({ offers: [] })] })
    expect(
      await screen.findByRole('heading', { name: 'Not in stock right now' })
    ).toBeTruthy()
    expect(screen.queryByText(/^From/)).toBeNull()
    expect(screen.queryByText(/VAT|listed by price/)).toBeNull()
    expect(
      screen.getByText('Marketplace does not sell this product.')
    ).toBeTruthy()
    expect(screen.queryByRole('list', { name: /^Stores/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'Find deal' })).toBeTruthy()
  })

  it('hides an image that cannot be loaded', async () => {
    const image = 'https://images.test/beam.webp'
    renderApp(url, { items: [makeItem({ image })] })
    const picture = await screen.findByRole<HTMLImageElement>('img', {
      name: 'Beam One'
    })
    expect(picture.src).toBe(image)

    fireEvent.error(picture)
    expect(screen.queryByRole('img', { name: 'Beam One' })).toBeNull()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Beam One' })
    ).toBeTruthy()
  })

  it('says that the product is loading', async () => {
    renderApp(url, { replies: { [path]: () => new Promise(() => {}) } })
    expect(await screen.findByText('Loading item…')).toBeTruthy()
  })

  it('says when the product does not exist', async () => {
    renderApp(url)
    expect(await screen.findByText('Item not found.')).toBeTruthy()
    expect(backLink('TV & video')).toBe('/categories/tv')
    expect(screen.queryByRole('link', { name: 'Find deal' })).toBeNull()
  })

  it.each([
    ['answers with an error', serverError],
    ['cannot be reached', () => Promise.reject(new TypeError('offline'))]
  ])('says so when the catalog %s', async (_name, reply) => {
    renderApp(url, { replies: { [path]: reply } })
    expect(await screen.findByText('Item could not be loaded.')).toBeTruthy()
    expect(screen.queryByText('Item not found.')).toBeNull()
  })

  it.each([
    ['our own limit', tooManyRequests],
    [
      'a firewall rule at Cloudflare',
      () => new Response('<h1>Rate limited</h1>', { status: 429 })
    ]
  ])('asks to wait after %s was reached', async (_name, reply) => {
    renderApp(url, { replies: { [path]: reply } })
    expect(
      await screen.findByText(
        'Too many requests. Please wait a minute and try again.'
      )
    ).toBeTruthy()
  })

  it('does not ask the catalog about an unknown category', async () => {
    const { catalog } = renderApp('/categories/nope/items/beam-one')
    expect(await screen.findByText('Item not found.')).toBeTruthy()
    expect(backLink('All categories')).toBe('/')
    expect(catalog.requests).toEqual([])
  })
})
