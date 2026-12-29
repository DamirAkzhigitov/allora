import { expect, onTestFinished, vi } from 'vitest'
import {
  setCatalogFetch,
  type FiltersResponse,
  type Item,
  type ItemDetail,
  type ItemListResponse
} from '../api/catalog.ts'
import { tvFilters } from './catalogData.ts'

export type FakeCatalogOptions = {
  items?: ItemDetail[]
  /** Categories the API knows, with their filters. */
  filters?: Record<string, FiltersResponse>
  /** Replaces the answer for a path, for example to fail or to never answer. */
  replies?: Record<string, () => Response | Promise<Response>>
}

const reserved = ['limit', 'offset', 'subcategory', 'sort', 'available']

/** Why the real API would answer 400, or undefined when the query is fine. */
function queryProblem(query: URLSearchParams, filters: FiltersResponse) {
  const limit = query.get('limit') ?? ''
  if (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 100)
    return `limit ${limit}`
  const offset = query.get('offset') ?? '0'
  if (!/^\d+$/.test(offset)) return `offset ${offset}`
  if (!['true', 'false', null].includes(query.get('available')))
    return `available ${query.get('available')}`

  const id = query.get('subcategory')
  const group = filters.subcategories.find((entry) => entry.id === id)
  if (id !== null && !group) return `subcategory ${id}`
  const attributes = group?.attributes ?? []

  const sort = (query.get('sort') ?? 'price').replace(/^-/, '')
  if (
    sort !== 'price' &&
    !attributes.some((entry) => entry.sortable && entry.key === sort)
  )
    return `sort ${sort}`

  for (const [key, value] of query) {
    if (reserved.includes(key)) continue
    const known = attributes.some((entry) => {
      if (!entry.filterable) return false
      if (entry.type === 'integer' || entry.type === 'decimal')
        return (
          [entry.key, `${entry.key}_min`, `${entry.key}_max`].includes(key) &&
          value.trim() !== '' &&
          Number.isFinite(Number(value))
        )
      if (entry.key !== key) return false
      if (entry.type === 'boolean') return ['true', 'false'].includes(value)
      const values = entry.type === 'multi_enum' ? value.split(',') : [value]
      return values.every((option) => entry.options.includes(option))
    })
    if (!known) return `${key}=${value}`
  }
  return undefined
}

function listItem(detail: ItemDetail): Item {
  const item: Partial<ItemDetail> = { ...detail }
  delete item.offers
  return item as Item
}

/**
 * Stands in for the backend until the test ends. It applies subcategory,
 * availability and paging. Sorting and spec filters are only checked for
 * validity, so tests for them look at `itemQueries`.
 *
 * A request the real API would not accept fails the test.
 */
export function fakeCatalog({
  items = [],
  filters = { tv: tvFilters },
  replies = {}
}: FakeCatalogOptions = {}) {
  const requests: string[] = []
  const itemQueries: Record<string, string>[] = []
  const unexpected: string[] = []

  function answer(method: string, url: URL) {
    const { pathname, searchParams } = url
    const match = pathname.match(
      /^\/api\/categories\/([^/]+)\/(?:(filters)|items(?:\/([^/]+))?)\/$/
    )
    const [, categoryId = '', filtersPath, itemId] = match ?? []
    const known = filters[categoryId]
    if (method !== 'GET' || !match || !known) {
      unexpected.push(`${method} ${url}`)
      return Response.json({ detail: 'Not found.' }, { status: 404 })
    }

    const isList = !filtersPath && !itemId
    if (isList) {
      itemQueries.push(Object.fromEntries(searchParams))
      const problem = queryProblem(searchParams, known)
      if (problem) {
        unexpected.push(`${method} ${url} (invalid ${problem})`)
        return Response.json({ detail: problem }, { status: 400 })
      }
    }
    if (replies[pathname]) return replies[pathname]()
    if (filtersPath) return Response.json(known)

    const inCategory = items.filter((item) => item.categoryId === categoryId)
    if (itemId) {
      const item = inCategory.find((entry) => entry.id === itemId)
      return item
        ? Response.json(item)
        : Response.json({ detail: 'Not found.' }, { status: 404 })
    }

    const subcategory = searchParams.get('subcategory')
    const available = searchParams.get('available')
    const matching = inCategory.filter(
      (item) =>
        (!subcategory || item.subcategoryId === subcategory) &&
        (!available || String(item.available) === available)
    )
    const offset = Number(searchParams.get('offset'))
    const limit = Number(searchParams.get('limit'))
    const body: ItemListResponse = {
      items: matching.slice(offset, offset + limit).map(listItem),
      total: matching.length,
      limit,
      offset
    }
    return Response.json(body)
  }

  async function catalogFetch(input: RequestInfo | URL, init?: RequestInit) {
    const request = new Request(input, init)
    const url = new URL(request.url)
    requests.push(url.pathname + url.search)
    return answer(request.method, url)
  }

  setCatalogFetch(catalogFetch)
  // Nothing should call fetch directly, and nothing may reach the network
  vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
    unexpected.push(`fetch ${input instanceof Request ? input.url : input}`)
    throw new TypeError('No network in tests')
  })
  onTestFinished(() => {
    setCatalogFetch((input, init) => fetch(input, init))
    expect(unexpected, 'unexpected catalog requests').toEqual([])
  })

  return { fetch: catalogFetch, requests, itemQueries }
}

export function serverError() {
  return Response.json({ detail: 'Server error.' }, { status: 500 })
}

export function tooManyRequests() {
  return Response.json({ detail: 'Too many requests.' }, { status: 429 })
}
