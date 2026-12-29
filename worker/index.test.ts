import { describe, expect, it } from 'vitest'
import indexHtml from '../index.html?raw'
import { makeItem } from '../src/test/catalogData.ts'
import {
  fakeCatalog,
  type FakeCatalogOptions
} from '../src/test/fakeCatalog.ts'
import { noLimits } from '../src/test/noLimits.ts'
import worker from './index.ts'

function open(
  path: string,
  options?: FakeCatalogOptions,
  template = () => new Response(indexHtml)
) {
  const assetRequests: string[] = []
  const response = worker.fetch(new Request(`https://shop.test${path}`), {
    ASSETS: {
      async fetch(input) {
        assetRequests.push(String(input instanceof Request ? input.url : input))
        return template()
      }
    },
    CATALOG: { fetch: fakeCatalog(options).fetch },
    ...noLimits
  })
  return { response, assetRequests }
}

/** Reads the saved state the way a browser would: up to the first </script>. */
function savedState(page: string) {
  const start = '<script>window.__PRELOADED_STATE__ = '
  const from = page.indexOf(start)
  expect(from).toBeGreaterThan(-1)
  const json = page.slice(
    from + start.length,
    page.indexOf('</script', from + start.length)
  )
  return { json, state: JSON.parse(json) as unknown }
}

describe('worker', () => {
  it('puts the page, its meta and its state in the template', async () => {
    const { response, assetRequests } = open(
      '/categories/tv/items/beam-one?from=home',
      { items: [makeItem()] }
    )
    const result = await response
    const page = await result.text()

    expect(result.status).toBe(200)
    expect(result.headers.get('content-type')).toBe('text/html;charset=UTF-8')
    expect(assetRequests).toEqual(['https://shop.test/index.html'])

    expect(page).toContain('<title>Beam One | Marketplace</title>')
    expect(page).toContain(
      '<meta name="description" content="Beam One in the Marketplace catalog'
    )
    expect(page).toMatch(
      /<div id="root"><div class="site">.*<h1>Beam One<\/h1>/s
    )
    expect(JSON.stringify(savedState(page).state)).toContain('Beam One')
    expect(page).not.toMatch(/<!--app-/)
    expect(page).not.toContain('catalog.internal')
  })

  it('passes the filters from the address on', async () => {
    const { response } = open('/categories/tv?subcategory=television', {
      items: [
        makeItem(),
        makeItem({ id: 'b', subcategoryId: 'television', title: 'Wide TV' })
      ]
    })
    const page = await (await response).text()
    expect(page).toContain('Wide TV')
    expect(page).not.toContain('Beam One')
  })

  it('does not let a product title break out of the saved state', async () => {
    const title = 'Beam </script><script>alert(1)</script><!-- x'
    const { response } = open('/categories/tv/items/beam-one', {
      items: [makeItem({ title })]
    })
    const page = await (await response).text()
    const { json, state } = savedState(page)

    expect(json).not.toContain('<')
    expect(JSON.stringify(state)).toContain(JSON.stringify(title))
    expect(page).not.toContain('<script>alert(1)')
  })

  it('keeps $& and similar patterns in titles', async () => {
    const title = "Beam $& $1 $$ $` $'"
    const { response } = open('/categories/tv/items/beam-one', {
      items: [makeItem({ title })]
    })
    const page = await (await response).text()

    expect(page).toContain(`<title>Beam $&amp; $1 $$ $\` $' | Marketplace`)
    expect(page).toContain('<h1>Beam $&amp; $1 $$ $` $&#x27;</h1>')
    expect(JSON.stringify(savedState(page).state)).toContain(title)
  })

  it('still answers when the catalog is down', async () => {
    const { response } = open('/categories/tv/items/beam-one', {
      replies: {
        '/api/categories/tv/items/beam-one/': () =>
          Promise.reject(new TypeError('offline'))
      }
    })
    const result = await response
    expect(result.status).toBe(200)
    const page = await result.text()
    expect(page).toContain('Item could not be loaded.')
    expect(page).not.toContain('catalog.internal')
  })

  it.each([404, 503])(
    'returns status %i when the template is missing',
    async (status) => {
      const { response } = open(
        '/',
        {},
        () => new Response('internal details', { status })
      )
      const result = await response
      expect(result.status).toBe(status)
      expect(await result.text()).toBe('Not found')
    }
  )
})
