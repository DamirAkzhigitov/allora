import type {
  Attribute,
  FiltersResponse,
  Item,
  ItemDetail,
  ItemListResponse,
  Offer
} from '../../src/api/catalog.ts'
import { APP_URL, STUB_URL } from '../addresses.ts'

type Subcategory = FiltersResponse['subcategories'][number]

const PAGE_PARAMS = ['subcategory', 'sort', 'available', 'limit', 'offset']

/** Every category except `tv` is empty. */
const CATEGORY_IDS = [
  'home-appliances',
  'small-appliances',
  'music',
  'tv',
  'pc',
  'phones',
  'climate',
  'gaming',
  'photo',
  'smart-home'
]

const TV_SUBCATEGORIES: Subcategory[] = [
  {
    id: 'television',
    title: 'Televisions',
    detail: 'Made-up televisions',
    attributes: [
      {
        key: 'screen_inches',
        label: 'Screen size',
        type: 'integer',
        unit: 'in',
        filterable: true,
        sortable: true,
        options: []
      },
      {
        key: 'features',
        label: 'Features',
        type: 'multi_enum',
        unit: '',
        filterable: true,
        sortable: false,
        options: ['wifi', 'bluetooth', 'voice_control']
      }
    ]
  },
  {
    id: 'projector',
    title: 'Projectors',
    detail: 'Made-up projectors',
    attributes: [
      {
        key: 'brightness_lumens',
        label: 'Brightness',
        type: 'integer',
        unit: 'lm',
        filterable: true,
        sortable: true,
        options: []
      },
      {
        key: 'resolution',
        label: 'Resolution',
        type: 'enum',
        unit: '',
        filterable: true,
        sortable: false,
        options: ['720p', '1080p', 'UHD 4K']
      },
      {
        key: 'portable',
        label: 'Portable',
        type: 'boolean',
        unit: '',
        filterable: true,
        sortable: false,
        options: []
      }
    ]
  }
]

/** Stores by letter. C has no logo, and `-` is a store that has not agreed. */
type StoreLetter = 'A' | 'B' | 'C' | '-'

/** Far enough ahead for the discount to run in every test. */
const SALE_ENDS_AT = '2099-12-31T22:00:00Z'

/** A third number is the old price of a discount. */
type StoreRow = [letter: StoreLetter, price: number, oldPrice?: number]

/** Logos and store pages are the real demo files, served by the app. */
function storeOffer([letter, price, oldPrice]: StoreRow, id: string): Offer {
  const common = {
    price: price.toFixed(2),
    currency: 'EUR',
    oldPrice: oldPrice?.toFixed(2) ?? null,
    saleEndsAt: oldPrice ? SALE_ENDS_AT : null
  }
  if (letter === '-') return { ref: null, store: null, url: null, ...common }
  const key = letter.toLowerCase()
  return {
    ref: `${id}-${key}`,
    store: {
      name: `Demo Store ${letter}`,
      logo:
        letter === 'C' ? null : `${APP_URL}/demo-stores/demo-store-${key}.svg`
    },
    url: `${APP_URL}/demo-stores/store.html?store=${key}&product=${id}&utm_source=agoralane&utm_medium=referral`,
    ...common
  }
}

/** `stores` has the stores with the product in stock, cheapest first. */
function tvItem(
  id: string,
  fields: Pick<Item, 'subcategoryId' | 'title' | 'brand' | 'specs' | 'image'>,
  stores: StoreRow[]
): ItemDetail {
  const offers = stores.map((store) => storeOffer(store, id))
  return {
    ...fields,
    id,
    categoryId: 'tv',
    detail: `${fields.title}, a made-up product for tests`,
    available: offers.length > 0,
    fromPrice: offers[0]?.price ?? null,
    fromCurrency: offers[0]?.currency ?? null,
    fromOldPrice: offers[0]?.oldPrice ?? null,
    fromSaleEndsAt: offers[0]?.saleEndsAt ?? null,
    storeCount: offers.length,
    hasStoreLink: offers.some((offer) => offer.url !== null),
    offers
  }
}

function numbered(count: number) {
  return Array.from({ length: count }, (_, index) => index + 1)
}

function twoDigits(value: number) {
  return String(value).padStart(2, '0')
}

/**
 * 16 televisions in four stores: every 4th is out of stock, every 3rd has no
 * Bluetooth. TV 02 has a discount in its cheapest store and in another one, TV 03
 * only in a store that is not the cheapest.
 */
const televisions = numbered(16).map((n) =>
  tvItem(
    `testvision-${twoDigits(n)}`,
    {
      subcategoryId: 'television',
      title: `Testvision TV ${twoDigits(n)}`,
      brand: 'Testvision',
      image: `${STUB_URL}/images/television.svg`,
      specs: {
        screen_inches: 30 + n,
        features: n % 3 === 0 ? ['wifi'] : ['wifi', 'bluetooth']
      }
    },
    n % 4 === 0
      ? []
      : [
          ['B', 200 + n * 10, n === 2 ? 1299 : undefined],
          ['-', 210 + n * 10],
          ['A', 220 + n * 10, n === 2 || n === 3 ? 320 : undefined],
          ['C', 230 + n * 10]
        ]
  )
)

/**
 * 10 projectors in one store each. For even numbers that store has not agreed
 * to be named. The last one is out of stock and has no brightness.
 */
const projectors = numbered(10).map((n) =>
  tvItem(
    `mockbeam-${twoDigits(n)}`,
    {
      subcategoryId: 'projector',
      title: `Mockbeam Projector ${twoDigits(n)}`,
      brand: 'Mockbeam',
      image: '',
      specs: {
        ...(n === 10 ? {} : { brightness_lumens: n * 500 }),
        resolution: ['720p', '1080p', 'UHD 4K'][n % 3],
        portable: n <= 4
      }
    },
    n === 10 ? [] : [[n % 2 === 0 ? '-' : 'A', 1000 - n * 50]]
  )
)

const TV_ITEMS = [...televisions, ...projectors]

class BadRequest extends Error {}

function compare(a: unknown, b: unknown) {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b), 'en')
}

function numberParam(name: string, value: string) {
  if (value.trim() === '' || !Number.isFinite(Number(value))) {
    throw new BadRequest(`${name} must be a number.`)
  }
  return Number(value)
}

function integerParam(name: string, value: string, min: number, max: number) {
  const number = numberParam(name, value)
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new BadRequest(`${name} is out of range.`)
  }
  return number
}

function matchesSpec(
  value: unknown,
  attribute: Attribute,
  suffix: string,
  name: string,
  raw: string[]
) {
  switch (attribute.type) {
    case 'integer':
    case 'decimal': {
      const wanted = numberParam(name, raw[0])
      if (typeof value !== 'number') return false
      if (suffix === '_min') return value >= wanted
      if (suffix === '_max') return value <= wanted
      return value === wanted
    }
    case 'boolean':
      if (raw[0] !== 'true' && raw[0] !== 'false') {
        throw new BadRequest(`${name} must be true or false.`)
      }
      return value === (raw[0] === 'true')
    case 'enum':
    case 'multi_enum': {
      const wanted =
        attribute.type === 'enum'
          ? raw
          : raw.flatMap((entry) => entry.split(','))
      if (wanted.some((entry) => !attribute.options.includes(entry))) {
        throw new BadRequest(`${name} has an unknown option.`)
      }
      const present = Array.isArray(value) ? value : [value]
      return wanted.every((entry) => present.includes(entry))
    }
  }
}

function findSpec(attributes: Attribute[], name: string) {
  for (const attribute of attributes) {
    if (!attribute.filterable) continue
    if (name === attribute.key) return { attribute, suffix: '' }
    if (attribute.type !== 'integer' && attribute.type !== 'decimal') continue
    for (const suffix of ['_min', '_max']) {
      if (name === attribute.key + suffix) return { attribute, suffix }
    }
  }
  throw new BadRequest(`Unknown filter ${name}.`)
}

function sortItems(items: Item[], sort: string, attributes: Attribute[]) {
  const descending = sort.startsWith('-')
  const key = descending ? sort.slice(1) : sort
  const sortable = attributes.some(
    (attribute) => attribute.key === key && attribute.sortable
  )
  if (key !== 'price' && !sortable) {
    throw new BadRequest(`Cannot sort by ${key}.`)
  }

  const valueOf = (item: Item) =>
    key === 'price'
      ? item.fromPrice === null
        ? null
        : Number(item.fromPrice)
      : (item.specs[key] ?? null)

  return items.toSorted((a, b) => {
    const left = valueOf(a)
    const right = valueOf(b)
    // Items without a value stay last in both directions
    if (left === null || right === null) {
      return Number(left === null) - Number(right === null)
    }
    return descending ? compare(right, left) : compare(left, right)
  })
}

function listItems(
  categoryItems: ItemDetail[],
  subcategories: Subcategory[],
  search: URLSearchParams
): ItemListResponse {
  let items: Item[] = categoryItems.toSorted((a, b) =>
    compare(a.title, b.title)
  )

  const subcategoryId = search.get('subcategory')
  const attributes =
    subcategories.find((entry) => entry.id === subcategoryId)?.attributes ?? []
  if (subcategoryId) {
    items = items.filter((item) => item.subcategoryId === subcategoryId)
  }

  const available = search.get('available')
  if (available) {
    items = items.filter((item) => String(item.available) === available)
  }

  // Without a subcategory there are no attributes, so any spec is an error
  for (const name of new Set(search.keys())) {
    if (PAGE_PARAMS.includes(name)) continue
    const { attribute, suffix } = findSpec(attributes, name)
    const raw = search.getAll(name)
    items = items.filter((item) =>
      matchesSpec(item.specs[attribute.key], attribute, suffix, name, raw)
    )
  }

  const sort = search.get('sort')
  if (sort) items = sortItems(items, sort, attributes)

  const limit = integerParam('limit', search.get('limit') ?? '', 1, 100)
  const offset = integerParam(
    'offset',
    search.get('offset') ?? '0',
    0,
    Number.MAX_SAFE_INTEGER
  )

  const page = items.slice(offset, offset + limit)
  return {
    // Lists come without offers. JSON leaves out undefined values.
    items: page.map((item) => ({ ...item, offers: undefined })),
    total: items.length,
    limit,
    offset
  }
}

type StubResponse = { status: number; contentType: string; body: string }

function json(body: unknown, status = 200): StubResponse {
  return { status, contentType: 'application/json', body: JSON.stringify(body) }
}

const notFound = () => json({ detail: 'Not found.' }, 404)

/** Every count the app passed on, in order. The tests read them at /counts. */
const counts: unknown[] = []

export function catalogResponse(
  method: string,
  url: URL,
  body: string
): StubResponse {
  if (method === 'POST' && url.pathname === '/api/counts/') {
    counts.push(JSON.parse(body))
    return { status: 204, contentType: 'application/json', body: '' }
  }
  if (method !== 'GET') return json({ detail: 'Method not allowed.' }, 405)
  if (url.pathname === '/api/health/') return json({ status: 'ok' })
  if (url.pathname === '/counts') return json(counts)
  if (url.pathname === '/images/television.svg') {
    return {
      status: 200,
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60"><rect width="80" height="60" fill="gray"/></svg>'
    }
  }

  const [root, categories, categoryId, resource, itemId, ...rest] = url.pathname
    .split('/')
    .filter(Boolean)
    .map(decodeURIComponent)
  if (root !== 'api' || categories !== 'categories' || rest.length > 0) {
    return notFound()
  }
  if (!CATEGORY_IDS.includes(categoryId)) return notFound()

  const items = categoryId === 'tv' ? TV_ITEMS : []
  const subcategories = categoryId === 'tv' ? TV_SUBCATEGORIES : []

  if (resource === 'filters' && itemId === undefined) {
    return json({ subcategories } satisfies FiltersResponse)
  }
  if (resource !== 'items') return notFound()
  if (itemId !== undefined) {
    const item = items.find((entry) => entry.id === itemId)
    return item ? json(item) : notFound()
  }

  try {
    return json(listItems(items, subcategories, url.searchParams))
  } catch (error) {
    if (error instanceof BadRequest) return json({ detail: error.message }, 400)
    throw error
  }
}
