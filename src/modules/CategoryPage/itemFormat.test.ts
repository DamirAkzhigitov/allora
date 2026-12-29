import { describe, expect, it } from 'vitest'
import type { Attribute, FiltersResponse, Item } from '../../api/catalog.ts'
import {
  formatOption,
  formatSpecValue,
  itemHighlights,
  itemTags,
  mentionsWireless,
  selectedValues,
  specMeta
} from './itemFormat.ts'

function makeItem(patch: Partial<Item> = {}): Item {
  return {
    id: '1',
    categoryId: 'tv',
    subcategoryId: 'projectors',
    title: 'EB-W06',
    detail: '',
    brand: '',
    specs: {},
    image: '',
    available: true,
    fromPrice: null,
    fromCurrency: null,
    fromOldPrice: null,
    fromSaleEndsAt: null,
    storeCount: 0,
    hasStoreLink: false,
    ...patch
  }
}

function makeAttribute(key: string, label: string, unit = ''): Attribute {
  return {
    key,
    label,
    unit,
    type: 'integer',
    filterable: true,
    sortable: true,
    options: []
  }
}

const filters: FiltersResponse = {
  subcategories: [
    {
      id: 'tvs',
      title: 'TVs',
      detail: '',
      attributes: [
        makeAttribute('power_w', 'TV power', 'W'),
        makeAttribute('hdr', 'HDR')
      ]
    },
    {
      id: 'projectors',
      title: 'Projectors',
      detail: '',
      attributes: [
        makeAttribute('power_w', 'Lamp power', 'W'),
        makeAttribute('brightness_lumens', 'Brightness', 'lm')
      ]
    }
  ]
}

describe('formatOption', () => {
  it('replaces every underscore with a space', () => {
    expect(formatOption('ultra_short_throw')).toBe('ultra short throw')
  })
})

describe('formatSpecValue', () => {
  it.each([
    [3700, 'lm', '3700 lm'],
    [0, 'W', '0 W'],
    ['short_throw', '', 'short throw'],
    [true, '', 'Yes'],
    [false, '', 'No'],
    [['wi_fi', 'hdmi', 2], '', 'wi fi, hdmi, 2']
  ])('shows %j with unit "%s" as "%s"', (value, unit, text) => {
    expect(formatSpecValue(value, unit)).toBe(text)
  })

  it.each(['1920x1080', '1920 X 1080', '1920×1080', '1920 × 1080'])(
    'writes the size %s with a multiplication sign',
    (value) => {
      expect(formatSpecValue(value, '')).toBe('1920×1080')
    }
  )

  it('leaves the letter x alone in words', () => {
    expect(formatSpecValue('xbox 4x zoom', '')).toBe('xbox 4x zoom')
  })
})

describe('specMeta', () => {
  it('takes the attribute from the given subcategory', () => {
    expect(specMeta(filters, 'projectors', 'power_w')?.label).toBe('Lamp power')
    expect(specMeta(filters, 'tvs', 'power_w')?.label).toBe('TV power')
  })

  it('does not look in other subcategories', () => {
    expect(specMeta(filters, 'projectors', 'hdr')).toBeUndefined()
    expect(specMeta(filters, 'nope', 'hdr')).toBeUndefined()
  })

  it('looks everywhere when there is no subcategory', () => {
    expect(specMeta(filters, '', 'brightness_lumens')?.unit).toBe('lm')
  })

  it('finds nothing before the filters are loaded', () => {
    expect(specMeta(undefined, 'projectors', 'power_w')).toBeUndefined()
    expect(specMeta(undefined, '', 'power_w')).toBeUndefined()
  })
})

describe('mentionsWireless', () => {
  it.each(['Wireless speaker', 'With WiFi', 'wi-fi 6'])(
    'finds it in "%s"',
    (text) => {
      expect(mentionsWireless(makeItem({ title: text }))).toBe(true)
      expect(mentionsWireless(makeItem({ detail: text }))).toBe(true)
    }
  )

  it('is false for other items', () => {
    expect(mentionsWireless(makeItem({ title: 'Wired speaker' }))).toBe(false)
  })
})

describe('itemTags', () => {
  it('has no tags when nothing is known', () => {
    expect(itemTags(makeItem())).toEqual([])
  })

  it('starts with the brand, then specs, then features', () => {
    const item = makeItem({
      brand: 'Epson',
      specs: { features: ['lens_shift'], color: 'white', technology: '3lcd' }
    })
    expect(itemTags(item)).toEqual(['Epson', '3lcd', 'white', 'lens shift'])
  })

  it('shows at most four tags', () => {
    const item = makeItem({
      brand: 'Epson',
      specs: { features: ['a', 'b', 'c', 'd', 'e'] }
    })
    expect(itemTags(item)).toEqual(['Epson', 'a', 'b', 'c'])
  })

  it('skips repeated and blank values', () => {
    const item = makeItem({
      brand: 'LED',
      specs: { light_source: 'led', color: ' ', features: ['Led', 'hdmi'] }
    })
    expect(itemTags(item)).toEqual(['LED', 'hdmi'])
  })

  it('skips specs that are not text', () => {
    const item = makeItem({ specs: { channels: 2, color: ['red'] } })
    expect(itemTags(item)).toEqual([])
  })

  it('always shows Wireless when the text mentions it', () => {
    const item = makeItem({
      title: 'Wireless speaker',
      brand: 'JBL',
      specs: { features: ['a', 'b', 'c', 'd'] }
    })
    expect(itemTags(item)).toEqual(['JBL', 'a', 'b', 'Wireless'])
  })

  it('shows Wireless once when it is also a feature', () => {
    const item = makeItem({
      title: 'Wireless speaker',
      specs: { features: ['wireless', 'hdmi'] }
    })
    expect(itemTags(item)).toEqual(['hdmi', 'Wireless'])
  })
})

describe('itemHighlights', () => {
  it('shows the most useful specs first with labels and units', () => {
    const item = makeItem({
      specs: {
        power_w: 300,
        hdr: true,
        resolution: '1920x1080',
        brightness_lumens: 3700
      }
    })
    expect(itemHighlights(item, filters)).toEqual([
      { key: 'brightness_lumens', label: 'Brightness', value: '3700 lm' },
      { key: 'resolution', label: 'resolution', value: '1920×1080' },
      { key: 'power_w', label: 'Lamp power', value: '300 W' }
    ])
  })

  it('works before the filters are loaded', () => {
    const item = makeItem({ specs: { power_w: 300 } })
    expect(itemHighlights(item, undefined)).toEqual([
      { key: 'power_w', label: 'power w', value: '300' }
    ])
  })

  it('adds Wireless only when there is room', () => {
    const wireless = { key: 'wireless', label: 'Wireless', value: 'Yes' }
    const title = 'Wi-Fi projector'
    expect(itemHighlights(makeItem({ title }), filters)).toEqual([wireless])

    const full = itemHighlights(
      makeItem({ title, specs: { a: 1, b: 2, c: 3 } }),
      filters
    )
    expect(full.map((entry) => entry.key)).toEqual(['a', 'b', 'c'])
  })
})

describe('selectedValues', () => {
  it('splits the stored value', () => {
    expect(selectedValues({ color: 'red, blue,' }, 'color')).toEqual([
      'red',
      'blue'
    ])
  })

  it('is empty when the filter is not set', () => {
    expect(selectedValues({ color: 'red' }, 'features')).toEqual([])
    expect(selectedValues(undefined, 'color')).toEqual([])
  })
})
