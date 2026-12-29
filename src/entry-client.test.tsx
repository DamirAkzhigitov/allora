// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import indexHtml from '../index.html?raw'
import { makeItem, makeOffer } from './test/catalogData.ts'
import type { FakeCatalogOptions } from './test/fakeCatalog.ts'
import { noLimits } from './test/noLimits.ts'

const itemsPath = '/api/categories/tv/items/'

// entry-client.tsx starts the app when it is imported, so each test needs a
// fresh copy of the app modules.
beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('scrollTo', vi.fn())
})

/** Puts the page made by the worker in the document, without starting it. */
async function openServerPage(url: string, options: FakeCatalogOptions) {
  const { fakeCatalog } = await import('./test/fakeCatalog.ts')
  const { default: worker } = await import('../worker/index.ts')
  const catalog = fakeCatalog(options)
  const response = await worker.fetch(new Request(`https://shop.test${url}`), {
    ASSETS: { fetch: async () => new Response(indexHtml) },
    CATALOG: { fetch: catalog.fetch },
    ...noLimits
  })

  window.history.replaceState(null, '', url)
  const page = new DOMParser().parseFromString(
    await response.text(),
    'text/html'
  )
  document.head.innerHTML = page.head.innerHTML
  document.body.innerHTML = page.body.innerHTML
  // Scripts added this way do not run, so run the one with the state
  const stateScript = [...document.scripts].find((script) =>
    script.text.includes('__PRELOADED_STATE__')
  )
  new Function(stateScript?.text ?? '')()
  expect(window.__PRELOADED_STATE__).toBeDefined()

  const errors: unknown[] = []
  vi.spyOn(console, 'error').mockImplementation((...args) => {
    errors.push(args)
  })
  // React reports a page it had to render again as a window error
  const onError = (event: ErrorEvent) => {
    event.preventDefault()
    errors.push(event.error)
  }
  window.addEventListener('error', onError)
  onTestFinished(() => window.removeEventListener('error', onError))

  return {
    catalog,
    errors,
    serverRequests: catalog.requests.length,
    startApp: () => import('./entry-client.tsx')
  }
}

describe('hydration', () => {
  it('takes over a category page without loading it again', async () => {
    const page = await openServerPage('/categories/tv?subcategory=projector', {
      items: [makeItem()]
    })
    const heading = screen.getByRole('heading', { name: 'Beam One' })
    expect(page.serverRequests).toBe(2)

    await page.startApp()
    // The page reacts to clicks once React has taken over
    const grid = screen.getByRole('button', { name: 'Grid view' })
    await waitFor(async () => {
      await userEvent.click(grid)
      expect(grid.getAttribute('aria-pressed')).toBe('true')
    })

    expect(page.errors).toEqual([])
    expect(screen.getByRole('heading', { name: 'Beam One' })).toBe(heading)
    expect(page.catalog.requests).toHaveLength(page.serverRequests)
    expect(window.__PRELOADED_STATE__).toBeUndefined()

    await userEvent.click(screen.getByRole('checkbox', { name: 'white' }))
    await waitFor(() =>
      expect(page.catalog.itemQueries.at(-1)).toHaveProperty('color', 'white')
    )
  })

  it('takes over a product page without loading it again', async () => {
    const page = await openServerPage('/categories/tv/items/beam-one', {
      items: [makeItem({ image: 'https://images.test/beam.webp' })]
    })
    const heading = screen.getByRole('heading', { name: 'Beam One' })
    const picture = screen.getByRole('img', { name: 'Beam One' })

    await page.startApp()
    await waitFor(() => {
      picture.dispatchEvent(new Event('error'))
      expect(picture.isConnected).toBe(false)
    })

    expect(page.errors).toEqual([])
    expect(screen.getByRole('heading', { name: 'Beam One' })).toBe(heading)
    expect(screen.getByText('3000 lm')).toBeTruthy()
    expect(page.serverRequests).toBe(2)
    expect(page.catalog.requests).toHaveLength(page.serverRequests)
  })

  it.each([
    ['category', '/categories/tv'],
    ['product', '/categories/tv/items/beam-one']
  ])(
    'keeps the end date of a discount from the server: %s page',
    async (_name, url) => {
      onTestFinished(() => void vi.useRealTimers())
      vi.useFakeTimers({
        toFake: ['Date'],
        now: new Date('2026-12-31T12:00:00Z')
      })
      const offer = makeOffer('A', '80.00', {
        oldPrice: '100.00',
        saleEndsAt: '2027-01-10T22:00:00Z'
      })
      const page = await openServerPage(url, {
        items: [makeItem({ offers: [offer] })]
      })
      const text = document.querySelector('main')!.textContent
      expect(text).toContain('until 10 January 2027')

      // The browser opens it in the new year, where the year would be left out
      vi.setSystemTime(new Date('2027-01-01T12:00:00Z'))
      await page.startApp()
      // The button works once React has taken over
      const theme = screen.getByRole('button', { name: /theme/i })
      await waitFor(async () => {
        await userEvent.click(theme)
        expect(document.documentElement.dataset.theme).toBeDefined()
      })
      expect(page.errors).toEqual([])
      expect(document.querySelector('main')!.textContent).toBe(text)
    }
  )

  it('tries again in the browser when the server could not load', async () => {
    let online = false
    const page = await openServerPage('/categories/tv', {
      replies: {
        [itemsPath]: () => {
          if (!online) return new Response('', { status: 500 })
          return Response.json({
            items: [makeItem()],
            total: 1,
            limit: 20,
            offset: 0
          })
        }
      }
    })
    expect(screen.getByText('Items could not be loaded.')).toBeTruthy()

    online = true
    await page.startApp()
    expect(
      await screen.findByRole('heading', { name: 'Beam One' })
    ).toBeTruthy()
    expect(page.errors).toEqual([])
  })
})
