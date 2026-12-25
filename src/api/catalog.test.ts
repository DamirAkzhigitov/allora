import { describe, expect, it, vi } from 'vitest'
import {
  apiBase,
  categoryItemsApiSearch,
  categoryItemsArg,
  categoryPageSearch,
  isNotFoundError,
  itemImageSrc
} from './catalog.ts'

function read(query: string) {
  return categoryItemsArg('tv', new URLSearchParams(query))
}

describe('categoryItemsArg', () => {
  it('asks for the first page when the URL has no filters', () => {
    expect(read('')).toEqual({ categoryId: 'tv', limit: 20, offset: 0 })
  })

  it('reads every kind of filter', () => {
    expect(
      read(
        'subcategory=projectors&sort=-brightness_lumens&available=true&offset=40&color=white&power_w_min=100'
      )
    ).toEqual({
      categoryId: 'tv',
      limit: 20,
      offset: 40,
      subcategory: 'projectors',
      sort: '-brightness_lumens',
      available: 'true',
      specs: { color: 'white', power_w_min: '100' }
    })
  })

  it.each(['', '-20', '1.5', '1e3', '020', '+20', ' 20', 'abc', 'NaN'])(
    'starts from the first item when offset is %j',
    (offset) => {
      const search = new URLSearchParams({ offset })
      expect(categoryItemsArg('tv', search).offset).toBe(0)
    }
  )

  it('does not let the URL change the page size', () => {
    const arg = read('subcategory=projectors&limit=5000')
    expect(arg.limit).toBe(20)
    expect(arg.specs).toBeUndefined()
  })

  it('accepts only true and false for available', () => {
    expect(read('available=false').available).toBe('false')
    expect(read('available=yes')).not.toHaveProperty('available')
    expect(read('available=')).not.toHaveProperty('available')
  })

  it('ignores blank subcategory and sort', () => {
    expect(read('subcategory=%20&sort=%20')).toEqual(read(''))
  })

  it('drops specs and spec sorting without a subcategory', () => {
    expect(read('color=red&sort=brightness_lumens')).toEqual(read(''))
  })

  it.each(['price', '-price'])(
    'keeps sorting by %s without a subcategory',
    (sort) => {
      expect(read(`sort=${sort}`).sort).toBe(sort)
    }
  )

  it.each([
    ['repeated parameters', 'color=red&color=blue'],
    ['a comma separated list', 'color=red,blue'],
    ['duplicates', 'color=red&color=blue&color=red'],
    ['duplicates across both forms', 'color=red,blue&color=blue,red'],
    ['spaces and empty pieces', 'color=%20red%20,,&color=&color=blue']
  ])('merges values from %s', (_name, query) => {
    expect(read(`subcategory=projectors&${query}`).specs).toEqual({
      color: 'red,blue'
    })
  })

  it('leaves out specs that have no value', () => {
    expect(read('subcategory=projectors&color=&throw_type=,')).toEqual(
      read('subcategory=projectors')
    )
  })
})

describe('categoryItemsApiSearch', () => {
  it('always sends the page and leaves out unset filters', () => {
    expect(categoryItemsApiSearch(read(''))).toBe('limit=20&offset=0')
  })

  it('sends all filters', () => {
    const search = new URLSearchParams(
      categoryItemsApiSearch({
        categoryId: 'tv',
        limit: 20,
        offset: 40,
        subcategory: 'projectors',
        sort: 'price',
        available: 'false',
        specs: { features: 'wi-fi & more,hdmi' }
      })
    )
    expect(Object.fromEntries(search)).toEqual({
      limit: '20',
      offset: '40',
      subcategory: 'projectors',
      sort: 'price',
      available: 'false',
      features: 'wi-fi & more,hdmi'
    })
  })

  it('does not depend on the order of the specs', () => {
    const base = read('subcategory=projectors')
    expect(
      categoryItemsApiSearch({ ...base, specs: { color: 'red', angle: '1' } })
    ).toBe(
      categoryItemsApiSearch({ ...base, specs: { angle: '1', color: 'red' } })
    )
  })
})

describe('categoryPageSearch', () => {
  it('keeps the address clean on the first page without filters', () => {
    expect(categoryPageSearch(read('')).toString()).toBe('')
  })

  it('writes the offset but never the page size', () => {
    expect(categoryPageSearch(read('offset=20')).toString()).toBe('offset=20')
  })
})

describe('URL to filters and back', () => {
  it.each([
    '',
    'offset=40',
    'sort=-price&available=true',
    'subcategory=x&color=red&color=blue',
    'subcategory=x&color=red,blue&color=red',
    'offset=20&zoom=1&color=red&subcategory=x&sort=zoom&color=blue&available=false',
    'subcategory=x&power_w_min=10&power_w_max=20.5',
    'subcategory=x&features=wi-fi+%26+more&color=%C3%A9cru',
    'color=red&offset=-1&sort=zoom&limit=5'
  ])('is stable for "%s"', (query) => {
    const arg = read(query)
    const search = categoryPageSearch(arg)
    const again = categoryItemsArg('tv', new URLSearchParams(search.toString()))

    expect(again).toEqual(arg)
    expect(categoryPageSearch(again).toString()).toBe(search.toString())
  })

  it('keeps all values of a repeated filter', () => {
    const search = categoryPageSearch(
      read('subcategory=x&color=red&color=blue')
    )
    expect(search.getAll('color')).toEqual(['red,blue'])
    expect(search.get('subcategory')).toBe('x')
  })
})

describe('itemImageSrc', () => {
  it.each(['https://img.test/a.webp', 'http://img.test/a.webp', 'HTTPS://A.B'])(
    'accepts %s',
    (url) => {
      expect(itemImageSrc(url)).toBe(url)
    }
  )

  it('trims spaces around the address', () => {
    expect(itemImageSrc('  https://img.test/a.webp\n')).toBe(
      'https://img.test/a.webp'
    )
  })

  it.each([
    undefined,
    '',
    '  ',
    '/a.webp',
    '//img.test/a.webp',
    'javascript:alert(1)',
    'data:image/png;base64,AA',
    'see https://img.test/a.webp'
  ])('rejects %j', (value) => {
    expect(itemImageSrc(value)).toBe('')
  })
})

describe('apiBase', () => {
  it('uses the dev API when nothing is configured', () => {
    vi.stubEnv('VITE_API_URL', undefined)
    expect(apiBase()).toBe('https://api-dev.agoralane.com')
  })

  it.each(['http://127.0.0.1:8787', 'http://127.0.0.1:8787/'])(
    'uses the configured address %s without a trailing slash',
    (url) => {
      vi.stubEnv('VITE_API_URL', url)
      expect(apiBase()).toBe('http://127.0.0.1:8787')
    }
  )
})

describe('isNotFoundError', () => {
  it('recognises a 404 response', () => {
    expect(isNotFoundError({ status: 404, data: 'Not found' })).toBe(true)
  })

  it.each([
    undefined,
    null,
    404,
    'Not found',
    {},
    { status: 500 },
    { status: 'FETCH_ERROR', error: 'offline' },
    new Error('404')
  ])('is false for %o', (error) => {
    expect(isNotFoundError(error)).toBe(false)
  })
})
