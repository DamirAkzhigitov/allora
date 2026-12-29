import { describe, expect, it } from 'vitest'
import { render } from './entry-server.tsx'
import { makeItem } from './test/catalogData.ts'
import { fakeCatalog, serverError } from './test/fakeCatalog.ts'

/** The text a visitor sees, without tags and React's comment markers. */
function text(html: string) {
  return html
    .replace(/<!--.*?-->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
}

describe('render', () => {
  it('renders a category page with its products and filters', async () => {
    const catalog = fakeCatalog({ items: [makeItem()] })
    const page = await render('/categories/tv')

    expect(text(page.html)).toContain('Beam One')
    expect(text(page.html)).toContain('199.00 €')
    expect(text(page.html)).toContain('Projectors: Color')
    expect(page.html).toContain('href="/categories/tv/items/beam-one"')
    expect(page.title).toBe('TV & video | Marketplace')
    expect(page.description).toContain('Televisions and projectors')
    expect(catalog.requests.toSorted()).toEqual([
      '/api/categories/tv/filters/',
      '/api/categories/tv/items/?limit=20&offset=0'
    ])
  })

  it('uses the filters from the address', async () => {
    const catalog = fakeCatalog({
      items: [
        makeItem(),
        makeItem({ id: 'b', subcategoryId: 'television', title: 'Wide TV' })
      ]
    })
    const page = await render(
      '/categories/tv/?subcategory=projector&features=hdmi&features=usb&sort=price'
    )

    expect(catalog.itemQueries).toEqual([
      {
        limit: '20',
        offset: '0',
        subcategory: 'projector',
        features: 'hdmi,usb',
        sort: 'price'
      }
    ])
    expect(text(page.html)).toContain('Beam One')
    expect(text(page.html)).not.toContain('Wide TV')
  })

  it.each(['/categories/tv/items/beam-one', '/categories/tv/items/beam-one/'])(
    'renders the product page %s',
    async (url) => {
      const catalog = fakeCatalog({ items: [makeItem()] })
      const page = await render(url)

      expect(text(page.html)).toContain('A small test projector')
      expect(text(page.html)).toContain('199.00 €')
      expect(text(page.html)).toContain('3000 lm')
      expect(page.title).toBe('Beam One | Marketplace')
      expect(page.description).toMatch(/^Beam One in the Marketplace catalog/)
      expect(catalog.requests.toSorted()).toEqual([
        '/api/categories/tv/filters/',
        '/api/categories/tv/items/beam-one/'
      ])
    }
  )

  it('renders a missing product', async () => {
    fakeCatalog()
    const page = await render('/categories/tv/items/beam-one')
    expect(text(page.html)).toContain('Item not found.')
    expect(page.title).toBe('Product | Marketplace')
  })

  it.each([
    ['/', 'Home appliances', 'Marketplace | Products and prices in Cyprus'],
    ['/about', 'do not sell products', 'About | Marketplace'],
    ['/how-it-works', 'Find deal', 'How it works | Marketplace'],
    ['/privacy', 'Privacy', 'Privacy | Marketplace'],
    ['/terms', 'Terms', 'Terms | Marketplace'],
    ['/nope', 'Page not found.', 'Page not found | Marketplace'],
    ['/categories/nope', 'Category not found.', 'Page not found | Marketplace']
  ])('renders %s without the catalog', async (url, content, title) => {
    const catalog = fakeCatalog()
    const page = await render(url)
    const main = page.html.slice(page.html.indexOf('<main'))
    expect(text(main)).toContain(content)
    expect(page.title).toBe(title)
    expect(catalog.requests).toEqual([])
  })

  it.each([
    ['answers with errors', serverError],
    ['cannot be reached', () => Promise.reject(new TypeError('offline'))]
  ])('still renders pages when the catalog %s', async (_name, reply) => {
    fakeCatalog({
      replies: {
        '/api/categories/tv/items/': reply,
        '/api/categories/tv/filters/': reply,
        '/api/categories/tv/items/beam-one/': reply
      }
    })
    const category = await render('/categories/tv')
    expect(text(category.html)).toContain('Items could not be loaded.')
    expect(text(category.html)).toContain('Filters could not be loaded.')
    expect(category.title).toBe('TV & video | Marketplace')

    const item = await render('/categories/tv/items/beam-one')
    expect(text(item.html)).toContain('Item could not be loaded.')
    expect(item.title).toBe('Product | Marketplace')
  })

  it('does not share data between requests', async () => {
    fakeCatalog({ items: [makeItem()] })
    await render('/categories/tv/items/beam-one')
    const page = await render('/about')
    expect(JSON.stringify(page.state)).not.toContain('Beam One')
  })
})
