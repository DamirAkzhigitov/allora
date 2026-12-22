import { describe, expect, it } from 'vitest'
import indexHtml from '../index.html?raw'
import { categories } from './modules/Home/categories.ts'
import { applyDocumentMeta, pageMeta } from './pageMeta.ts'

const notFoundTitle = 'Page not found | Marketplace'

describe('pageMeta', () => {
  it.each([
    ['/', 'Marketplace | Products and prices in Cyprus', 'independent catalog'],
    ['/about', 'About | Marketplace', 'do not sell products'],
    ['/how-it-works', 'How it works | Marketplace', 'Browse a category'],
    ['/privacy', 'Privacy | Marketplace', 'theme preference'],
    ['/terms', 'Terms | Marketplace', 'informational catalog'],
    ['/categories/tv', 'TV & video | Marketplace', 'Televisions'],
    ['/categories/tv/items/42', 'Product | Marketplace', 'TV & video']
  ])('describes %s', (path, title, description) => {
    const meta = pageMeta(path)
    expect(meta.title).toBe(title)
    expect(meta.description).toContain(description)
  })

  it('knows every category', () => {
    for (const { id, title } of categories) {
      expect(pageMeta(`/categories/${id}`).title).toBe(`${title} | Marketplace`)
    }
  })

  it.each([
    ['/about/', '/about'],
    ['/about?from=home', '/about'],
    ['/about/?from=home', '/about'],
    ['/about#contact', '/about'],
    ['/?utm_source=x', '/'],
    ['', '/'],
    ['/categories/tv/?offset=20&color=red#list', '/categories/tv'],
    ['/categories/tv/items/42/?a=1', '/categories/tv/items/42'],
    ['/categories/%74v', '/categories/tv']
  ])('treats "%s" as %s', (url, path) => {
    expect(pageMeta(url)).toEqual(pageMeta(path))
  })

  it('uses the item title when it is known', () => {
    const meta = pageMeta('/categories/tv/items/42', '  Epson EB-W06 ')
    expect(meta.title).toBe('Epson EB-W06 | Marketplace')
    expect(meta.description).toMatch(/^Epson EB-W06 in the Marketplace catalog/)
  })

  it.each([null, '', '  '])(
    'falls back to a general title for item title %j',
    (title) => {
      expect(pageMeta('/categories/tv/items/42', title)).toEqual(
        pageMeta('/categories/tv/items/42')
      )
    }
  )

  it('ignores an item title on other pages', () => {
    expect(pageMeta('/about', 'Epson')).toEqual(pageMeta('/about'))
  })

  it.each([
    '/nope',
    '/About',
    '/about/team',
    '/categories',
    '/categories/nope',
    '/categories/tv/items',
    '/categories/tv/items/42/reviews'
  ])('reports %s as not found', (path) => {
    expect(pageMeta(path).title).toBe(notFoundTitle)
  })
})

describe('applyDocumentMeta', () => {
  it('fills in the real index.html', () => {
    const page = applyDocumentMeta(indexHtml, 'My title', 'My description')
    expect(page).toContain('<title>My title</title>')
    expect(page).toContain('<meta name="description" content="My description"')
    // The worker replaces these two later
    expect(page).toContain('<!--app-html-->')
    expect(page).toContain('<!--app-state-->')
  })

  it('escapes HTML so a product title cannot add markup', () => {
    const page = applyDocumentMeta(
      '<title><!--app-title--></title><meta content="<!--app-description-->">',
      '</title><script>alert(1)</script>',
      '32" TV & <b>stand</b> &amp;'
    )
    expect(page).toBe(
      '<title>&lt;/title&gt;&lt;script&gt;alert(1)&lt;/script&gt;</title>' +
        '<meta content="32&quot; TV &amp; &lt;b&gt;stand&lt;/b&gt; &amp;amp;">'
    )
  })

  it('keeps replacement patterns such as $& as plain text', () => {
    const page = applyDocumentMeta(
      '[<!--app-title-->][<!--app-description-->]',
      "$$ $1 $` $'",
      'Only $$9 $1'
    )
    expect(page).toBe("[$$ $1 $` $'][Only $$9 $1]")
    expect(applyDocumentMeta('[<!--app-title-->]', '$&', '')).toBe('[$&amp;]')
  })
})
