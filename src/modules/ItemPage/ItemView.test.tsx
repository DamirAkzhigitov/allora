// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { makeItem } from '../../test/catalogData.ts'
import { serverError, tooManyRequests } from '../../test/fakeCatalog.ts'
import { renderApp } from '../../test/renderApp.tsx'

const url = '/categories/tv/items/beam-one'
const path = '/api/categories/tv/items/beam-one/'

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
            { price: '199.00', currency: 'EUR', available: true },
            { price: '249.50', currency: 'EUR', available: false }
          ]
        })
      ]
    })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Beam One' })
    ).toBeTruthy()
    expect(screen.getByText('Testbrand')).toBeTruthy()
    expect(screen.getByText('A small test projector')).toBeTruthy()
    const rows = screen
      .getAllByRole('listitem')
      .map((row) => row.textContent?.trim())
    expect(rows).toEqual([
      'brightness_lumens3000',
      'portableYes',
      '199.00 EURAvailable',
      '249.50 EURUnavailable'
    ])
    expect(backLink('TV & video')).toBe('/categories/tv')
    expect(document.title).toBe('Beam One | Marketplace')
    expect(catalog.requests).toEqual([path])
  })

  it('opens a search from Find deal in a new tab', async () => {
    renderApp(url, { items: [makeItem()] })
    const link = await screen.findByRole<HTMLAnchorElement>('link', {
      name: 'Find deal'
    })
    const target = new URL(link.href)
    expect(target.origin).toBe('https://www.google.com')
    expect(target.searchParams.get('q')).toBe('Testbrand Beam One Cyprus')
    expect(link.target).toBe('_blank')
    expect(link.rel).toContain('noopener')
  })

  it('says when there are no prices', async () => {
    renderApp(url, { items: [makeItem({ offers: [] })] })
    expect(await screen.findByText('No prices yet.')).toBeTruthy()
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
