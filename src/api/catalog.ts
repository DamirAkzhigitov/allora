/** One store that has the product in stock. */
export type Offer = {
  /** Names this row when a click on it is counted. Null when there is no link. */
  ref: string | null
  /** Null until the store agrees to be named. */
  store: { name: string; logo: string | null } | null
  /** The product page in that store. */
  url: string | null
  price: string
  currency: string
  /** The store's regular price, only while its discount runs. */
  oldPrice: string | null
  /** When that discount ends, if the store says. */
  saleEndsAt: string | null
}

export type Item = {
  id: string
  categoryId: string
  subcategoryId: string
  title: string
  detail: string
  brand: string
  specs: Record<string, unknown>
  image: string
  available: boolean
  /** The cheapest price in stock, null when no store has the product. */
  fromPrice: string | null
  fromCurrency: string | null
  /** The discount of the store behind fromPrice. */
  fromOldPrice: string | null
  fromSaleEndsAt: string | null
  /** How many stores have the product in stock. */
  storeCount: number
  /** Whether at least one of those stores can be opened. */
  hasStoreLink: boolean
}

/** An http(s) address from the catalog, or an empty string for anything else. */
export function webUrl(address: string | null | undefined) {
  const value = address?.trim() ?? ''
  return /^https?:\/\//i.test(value) ? value : ''
}

export type ItemDetail = Item & {
  /** In stock only, cheapest first, so the first price equals fromPrice. */
  offers: Offer[]
}

export type Attribute = {
  key: string
  label: string
  type: 'integer' | 'decimal' | 'enum' | 'multi_enum' | 'boolean'
  unit: string
  filterable: boolean
  sortable: boolean
  options: string[]
}

export type FiltersResponse = {
  subcategories: {
    id: string
    title: string
    detail: string
    attributes: Attribute[]
  }[]
}

export const CATEGORY_PAGE_SIZE = 20

const CATEGORY_PAGE_PARAMS = new Set([
  'subcategory',
  'sort',
  'available',
  'limit',
  'offset'
])

export type CategoryItemsArg = {
  categoryId: string
  limit: number
  offset: number
  subcategory?: string
  sort?: string
  available?: 'true' | 'false'
  specs?: Record<string, string>
}

function parseOffset(raw: string | null) {
  if (!raw || !/^(0|[1-9]\d*)$/.test(raw)) return 0
  return Number(raw)
}

function specValues(params: URLSearchParams, key: string) {
  const values: string[] = []
  for (const raw of params.getAll(key)) {
    for (const piece of raw.split(',')) {
      const value = piece.trim()
      if (value && !values.includes(value)) values.push(value)
    }
  }
  return values
}

export function categoryItemsArg(
  categoryId: string,
  search: URLSearchParams
): CategoryItemsArg {
  const arg: CategoryItemsArg = {
    categoryId,
    limit: CATEGORY_PAGE_SIZE,
    offset: parseOffset(search.get('offset'))
  }
  const subcategory = search.get('subcategory')?.trim()
  if (subcategory) arg.subcategory = subcategory
  const sort = search.get('sort')?.trim()
  if (sort) arg.sort = sort
  const available = search.get('available')
  if (available === 'true' || available === 'false') arg.available = available

  if (!arg.subcategory) {
    if (arg.sort && arg.sort !== 'price' && arg.sort !== '-price')
      delete arg.sort
    return arg
  }

  const specs: Record<string, string> = {}
  for (const key of [...new Set(search.keys())].sort()) {
    if (CATEGORY_PAGE_PARAMS.has(key)) continue
    const values = specValues(search, key)
    if (values.length > 0) specs[key] = values.join(',')
  }
  if (Object.keys(specs).length > 0) arg.specs = specs
  return arg
}

export function categoryItemsApiSearch(arg: CategoryItemsArg) {
  const params = new URLSearchParams({
    limit: String(arg.limit),
    offset: String(arg.offset)
  })
  if (arg.subcategory) params.set('subcategory', arg.subcategory)
  if (arg.sort) params.set('sort', arg.sort)
  if (arg.available) params.set('available', arg.available)
  if (arg.specs) {
    for (const key of Object.keys(arg.specs).sort()) {
      params.set(key, arg.specs[key])
    }
  }
  return params.toString()
}

export function categoryPageSearch(arg: CategoryItemsArg) {
  const params = new URLSearchParams()
  if (arg.subcategory) params.set('subcategory', arg.subcategory)
  if (arg.sort) params.set('sort', arg.sort)
  if (arg.available) params.set('available', arg.available)
  if (arg.offset > 0) params.set('offset', String(arg.offset))
  if (arg.specs) {
    for (const key of Object.keys(arg.specs).sort()) {
      params.set(key, arg.specs[key])
    }
  }
  return params
}

export type ItemListResponse = {
  items: Item[]
  total: number
  limit: number
  offset: number
}

/** The backend answers to this name only. It exists nowhere but in the service binding. */
export const CATALOG_ORIGIN = 'https://catalog.internal'

/** Browsers ask the storefront's own address, and worker/api.ts passes it on. */
export function apiBase() {
  return typeof window === 'undefined' ? CATALOG_ORIGIN : window.location.origin
}

type CatalogFetch = (
  input: RequestInfo | URL,
  init?: RequestInit
) => Promise<Response>

let catalogFetch: CatalogFetch = (input, init) => fetch(input, init)

export function setCatalogFetch(next: CatalogFetch) {
  catalogFetch = next
}

export function catalogFetchFn(input: RequestInfo | URL, init?: RequestInit) {
  return catalogFetch(input, init)
}

export function isNotFoundError(error: unknown) {
  return Boolean(
    error &&
    typeof error === 'object' &&
    'status' in error &&
    error.status === 404
  )
}
