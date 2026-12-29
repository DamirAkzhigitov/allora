// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { makeItem } from '../../test/catalogData.ts'
import { serverError, tooManyRequests } from '../../test/fakeCatalog.ts'
import { pageQuery, renderApp } from '../../test/renderApp.tsx'

const itemsPath = '/api/categories/tv/items/'
const filtersPath = '/api/categories/tv/filters/'
const firstPage = { limit: '20', offset: '0' }

const projector = makeItem()
const television = makeItem({
  id: 'wide-tv',
  subcategoryId: 'television',
  title: 'Wide TV',
  specs: { screen_size: 55 },
  available: false,
  fromPrice: null,
  fromCurrency: null,
  offers: []
})
const items = [projector, television]

function manyItems(count: number) {
  return Array.from({ length: count }, (_, index) =>
    makeItem({ id: `item-${index + 1}`, title: `Projector ${index + 1}` })
  )
}

function product(name: string) {
  return screen.findByRole('heading', { level: 2, name })
}

function checkbox(name: string) {
  return screen.findByRole<HTMLInputElement>('checkbox', { name })
}

type Page = ReturnType<typeof renderApp>

/** Waits until the filters are in both the address bar and the API request. */
async function expectFilters(
  { catalog }: Page,
  filters: Record<string, string>
) {
  await waitFor(() => expect(pageQuery()).toEqual(filters))
  await waitFor(() =>
    expect(catalog.itemQueries.at(-1)).toEqual({ ...firstPage, ...filters })
  )
}

describe('product list', () => {
  it('shows the products of the category', async () => {
    const { catalog } = renderApp('/categories/tv', { items })

    const card = (await product('Beam One')).closest('li')!
    expect(within(card).getByText('199.00 EUR')).toBeTruthy()
    expect(within(card).getByText('Available')).toBeTruthy()
    expect(within(card).getByText('Brightness')).toBeTruthy()
    expect(within(card).getByText('3000 lm')).toBeTruthy()
    const deal = within(card).getByRole<HTMLAnchorElement>('link', {
      name: 'Find deal'
    })
    expect(new URL(deal.href).searchParams.get('q')).toBe(
      'Testbrand Beam One Cyprus'
    )

    const soldOut = (await product('Wide TV')).closest('li')!
    expect(within(soldOut).getByText('No price yet')).toBeTruthy()
    expect(within(soldOut).getByText('Unavailable')).toBeTruthy()

    expect(
      screen.getByRole('heading', { level: 1, name: 'TV & video' })
    ).toBeTruthy()
    expect(document.title).toBe('TV & video | Marketplace')
    expect(catalog.itemQueries).toEqual([firstPage])
  })

  it('opens a product', async () => {
    const { user } = renderApp('/categories/tv', { items })
    await user.click(await screen.findByRole('link', { name: 'Beam One' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Beam One' })
    ).toBeTruthy()
    expect(window.location.pathname).toBe('/categories/tv/items/beam-one')
    await waitFor(() => expect(document.title).toBe('Beam One | Marketplace'))
  })

  it('switches between list and grid', async () => {
    const { user } = renderApp('/categories/tv', { items })
    await product('Beam One')
    const list = screen.getByRole('button', { name: 'List view' })
    const grid = screen.getByRole('button', { name: 'Grid view' })
    expect(list.getAttribute('aria-pressed')).toBe('true')
    expect(grid.getAttribute('aria-pressed')).toBe('false')

    await user.click(grid)
    expect(list.getAttribute('aria-pressed')).toBe('false')
    expect(grid.getAttribute('aria-pressed')).toBe('true')
    expect(await product('Beam One')).toBeTruthy()
  })
})

describe('filters', () => {
  it('filters by subcategory and back to all', async () => {
    const page = renderApp('/categories/tv', { items })
    await page.user.click(await checkbox('Projectors'))

    await expectFilters(page, { subcategory: 'projector' })
    await waitFor(() => expect(screen.queryByText('Wide TV')).toBeNull())
    expect(await product('Beam One')).toBeTruthy()
    expect((await checkbox('Projectors')).checked).toBe(true)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Projectors' })
    ).toBeTruthy()

    await page.user.click(await checkbox('All TV & video'))
    expect(await product('Wide TV')).toBeTruthy()
    expect(pageQuery()).toEqual({})
  })

  it('filters by one value', async () => {
    const page = renderApp('/categories/tv?subcategory=projector', { items })
    await page.user.click(await checkbox('white'))
    await expectFilters(page, { subcategory: 'projector', color: 'white' })

    await page.user.click(await checkbox('dark grey'))
    await expectFilters(page, { subcategory: 'projector', color: 'dark_grey' })
    expect((await checkbox('white')).checked).toBe(false)
    expect((await checkbox('dark grey')).checked).toBe(true)

    await page.user.click(await checkbox('dark grey'))
    await waitFor(() =>
      expect(pageQuery()).toEqual({ subcategory: 'projector' })
    )
  })

  it('filters by several values', async () => {
    const page = renderApp('/categories/tv?subcategory=projector', { items })
    await page.user.click(await checkbox('hdmi'))
    await page.user.click(await checkbox('lens shift'))
    await expectFilters(page, {
      subcategory: 'projector',
      features: 'hdmi,lens_shift'
    })

    await page.user.click(await checkbox('hdmi'))
    await expectFilters(page, {
      subcategory: 'projector',
      features: 'lens_shift'
    })
  })

  it('filters by a range', async () => {
    const page = renderApp('/categories/tv?subcategory=projector', { items })
    await page.user.type(
      await screen.findByRole('textbox', { name: 'from' }),
      '1000{Enter}'
    )
    await expectFilters(page, {
      subcategory: 'projector',
      brightness_lumens_min: '1000'
    })

    await page.user.type(
      screen.getByRole('textbox', { name: 'to' }),
      '4000{Enter}'
    )
    await expectFilters(page, {
      subcategory: 'projector',
      brightness_lumens_min: '1000',
      brightness_lumens_max: '4000'
    })

    await page.user.clear(screen.getByRole('textbox', { name: 'from' }))
    await page.user.tab()
    await expectFilters(page, {
      subcategory: 'projector',
      brightness_lumens_max: '4000'
    })
  })

  it('filters by yes or no', async () => {
    const page = renderApp('/categories/tv?subcategory=projector', { items })
    await page.user.click(await checkbox('Yes'))
    await expectFilters(page, { subcategory: 'projector', portable: 'true' })
    expect((await checkbox('Yes')).checked).toBe(true)

    await page.user.click(await checkbox('Yes'))
    await waitFor(() =>
      expect(pageQuery()).toEqual({ subcategory: 'projector' })
    )
  })

  it('filters by availability', async () => {
    const page = renderApp('/categories/tv', { items })
    await product('Wide TV')
    await page.user.click(await checkbox('Available now'))

    await expectFilters(page, { available: 'true' })
    await waitFor(() => expect(screen.queryByText('Wide TV')).toBeNull())
    expect(await product('Beam One')).toBeTruthy()
  })

  it('picks the subcategory when a filter of that subcategory is used', async () => {
    const page = renderApp('/categories/tv', { items })
    expect(
      await screen.findByRole('button', { name: 'Projectors: Color' })
    ).toBeTruthy()
    await page.user.click(await checkbox('white'))
    await expectFilters(page, { subcategory: 'projector', color: 'white' })
  })

  it('drops the filters of the old subcategory when another is picked', async () => {
    const page = renderApp(
      '/categories/tv?subcategory=projector&color=white&available=true&sort=brightness_lumens',
      { items }
    )
    await page.user.click(await checkbox('Televisions'))
    await expectFilters(page, { subcategory: 'television', available: 'true' })
  })

  it('shows the filters from the address', async () => {
    const page = renderApp(
      '/categories/tv?subcategory=projector&features=hdmi&features=usb&brightness_lumens_min=500&portable=true',
      { items }
    )
    expect((await checkbox('hdmi')).checked).toBe(true)
    expect((await checkbox('usb')).checked).toBe(true)
    expect((await checkbox('lens shift')).checked).toBe(false)
    expect((await checkbox('Yes')).checked).toBe(true)
    expect(
      screen.getByRole<HTMLInputElement>('textbox', { name: 'from' }).value
    ).toBe('500')
    expect(page.catalog.itemQueries).toEqual([
      {
        ...firstPage,
        subcategory: 'projector',
        features: 'hdmi,usb',
        brightness_lumens_min: '500',
        portable: 'true'
      }
    ])
  })

  it('resets all filters and returns to the first page', async () => {
    const page = renderApp(
      '/categories/tv?subcategory=projector&color=white&available=true&offset=20',
      { items: [...manyItems(25), television] }
    )
    await product('Projector 21')
    await page.user.click(screen.getByRole('button', { name: 'Reset all' }))

    await expectFilters(page, {})
    expect(await product('Projector 1')).toBeTruthy()
    expect((await checkbox('Available now')).checked).toBe(false)
    expect((await checkbox('All TV & video')).checked).toBe(true)
  })

  it('goes back to the previous filters', async () => {
    const page = renderApp('/categories/tv', { items })
    await page.user.click(await checkbox('Projectors'))
    await waitFor(() => expect(screen.queryByText('Wide TV')).toBeNull())

    window.history.back()
    expect(await product('Wide TV')).toBeTruthy()
    expect((await checkbox('Projectors')).checked).toBe(false)
  })
})

describe('sorting', () => {
  it.each([
    ['Price: Low to High', 'price'],
    ['Price: High to Low', '-price']
  ])('sorts by %s', async (name, sort) => {
    const page = renderApp('/categories/tv', { items })
    await product('Beam One')
    await page.user.click(screen.getByRole('button', { name }))

    await expectFilters(page, { sort })
    expect(
      screen.getByRole('button', { name }).getAttribute('aria-pressed')
    ).toBe('true')
  })

  it('sorts by name when nothing is picked', async () => {
    const page = renderApp('/categories/tv?sort=price', { items })
    await product('Beam One')
    const name = screen.getByRole('button', { name: 'Name' })
    expect(name.getAttribute('aria-pressed')).toBe('false')

    await page.user.click(name)
    await expectFilters(page, {})
    expect(name.getAttribute('aria-pressed')).toBe('true')
  })

  it('sorts by a spec within its subcategory', async () => {
    const page = renderApp('/categories/tv', { items })
    await page.user.click(
      await screen.findByRole('button', { name: 'Projectors: Brightness' })
    )
    await expectFilters(page, {
      subcategory: 'projector',
      sort: 'brightness_lumens'
    })
  })
})

describe('paging', () => {
  it('moves through the pages', async () => {
    const page = renderApp('/categories/tv?subcategory=projector', {
      items: manyItems(45)
    })
    await product('Projector 1')
    const pager = within(
      screen.getByRole('navigation', { name: 'Catalog pages' })
    )
    const previous = pager.getByRole<HTMLButtonElement>('button', {
      name: 'Previous'
    })
    const next = pager.getByRole<HTMLButtonElement>('button', { name: 'Next' })
    expect(pager.getByText('1–20 of 45')).toBeTruthy()
    expect(previous.disabled).toBe(true)

    await page.user.click(next)
    expect(await product('Projector 21')).toBeTruthy()
    await expectFilters(page, { subcategory: 'projector', offset: '20' })
    expect(screen.queryByText('Projector 20')).toBeNull()
    expect(pager.getByText('21–40 of 45')).toBeTruthy()

    await page.user.click(next)
    expect(await product('Projector 45')).toBeTruthy()
    expect(pager.getByText('41–45 of 45')).toBeTruthy()
    expect(next.disabled).toBe(true)

    await page.user.click(previous)
    expect(await product('Projector 21')).toBeTruthy()
    expect(pageQuery()).toEqual({ subcategory: 'projector', offset: '20' })
  })

  it('has no pager when everything fits on one page', async () => {
    renderApp('/categories/tv', { items: manyItems(20) })
    await product('Projector 20')
    expect(
      screen.queryByRole('navigation', { name: 'Catalog pages' })
    ).toBeNull()
  })

  it('returns to the first page when a filter changes', async () => {
    const page = renderApp('/categories/tv?offset=20', { items: manyItems(25) })
    await product('Projector 21')
    await page.user.click(await checkbox('Available now'))
    await expectFilters(page, { available: 'true' })
    expect(await product('Projector 1')).toBeTruthy()
  })
})

describe('states', () => {
  it('says that products are loading', async () => {
    let reply: (response: Response) => void = () => {}
    renderApp('/categories/tv', {
      replies: {
        [itemsPath]: () =>
          new Promise((resolve) => {
            reply = resolve
          })
      }
    })
    expect(await screen.findByText('Loading items…')).toBeTruthy()
    expect(screen.queryByText('No items yet.')).toBeNull()

    await checkbox('Projectors')
    reply(Response.json({ items: [], total: 0, limit: 20, offset: 0 }))
    expect(await screen.findByText('No items yet.')).toBeTruthy()
    expect(screen.queryByText('Loading items…')).toBeNull()
  })

  it('treats a 404 for the list as an empty category', async () => {
    renderApp('/categories/tv', {
      replies: {
        [itemsPath]: () =>
          Response.json({ detail: 'Not found.' }, { status: 404 })
      }
    })
    expect(await screen.findByText('No items yet.')).toBeTruthy()
    expect(screen.queryByText('Items could not be loaded.')).toBeNull()
  })

  it.each([
    ['answers with an error', serverError],
    ['cannot be reached', () => Promise.reject(new TypeError('offline'))]
  ])('says so when the catalog %s', async (_name, reply) => {
    renderApp('/categories/tv', { replies: { [itemsPath]: reply } })
    expect(await screen.findByText('Items could not be loaded.')).toBeTruthy()
    expect(screen.queryByText('No items yet.')).toBeNull()
    expect(await checkbox('Projectors')).toBeTruthy()
  })

  it('asks to wait after too many requests, and works again later', async () => {
    const replies: Record<string, () => Response> = {}
    const { user } = renderApp('/categories/tv', { items, replies })
    expect(await product('Beam One')).toBeTruthy()

    replies[itemsPath] = tooManyRequests
    await user.click(await checkbox('Projectors'))
    const message = 'Too many requests. Please wait a minute and try again.'
    expect(await screen.findByText(message)).toBeTruthy()

    delete replies[itemsPath]
    await user.click(await checkbox('Televisions'))
    expect(await product('Wide TV')).toBeTruthy()
    expect(screen.queryByText(message)).toBeNull()
  })

  it('still shows products when only the filters fail', async () => {
    renderApp('/categories/tv', {
      items,
      replies: { [filtersPath]: serverError }
    })
    expect(await screen.findByText('Filters could not be loaded.')).toBeTruthy()
    expect(await product('Beam One')).toBeTruthy()
    expect(screen.queryByText('Items could not be loaded.')).toBeNull()
  })

  it('does not ask the catalog about an unknown category', async () => {
    const { catalog } = renderApp('/categories/nope')
    expect(await screen.findByText('Category not found.')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'All categories' }).getAttribute('href')
    ).toBe('/')
    expect(catalog.requests).toEqual([])
  })
})
