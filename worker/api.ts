import { CATALOG_ORIGIN } from '../src/api/catalog.ts'
import { readCount } from './counts.ts'

export type Catalog = {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>
}

export type RateLimit = {
  limit(options: { key: string; delta?: number }): Promise<{ success: boolean }>
}

export type ApiEnv = {
  CATALOG: Catalog
  API_LIMIT: RateLimit
  CHECK_LIMIT: RateLimit
  /** Lets the same count of the same visitor through once a minute. */
  REPEAT_LIMIT: RateLimit
}

type Route = {
  method: 'GET' | 'POST'
  path: RegExp
  limit: 'API_LIMIT' | 'CHECK_LIMIT'
  /** Reads what the visitor sent. Without it, a body is ignored. */
  read?: typeof readCount
}

/** Everything visitors and apps may call. A new API route stays private until it is added here. */
const ROUTES: Route[] = [
  { method: 'GET', path: /^\/api\/health$/, limit: 'API_LIMIT' },
  {
    method: 'GET',
    path: /^\/api\/categories\/[^/]+\/filters$/,
    limit: 'API_LIMIT'
  },
  {
    method: 'GET',
    path: /^\/api\/categories\/[^/]+\/items$/,
    limit: 'API_LIMIT'
  },
  {
    method: 'GET',
    path: /^\/api\/categories\/[^/]+\/items\/[^/]+$/,
    limit: 'API_LIMIT'
  },
  // Makes the backend call stores, so it has its own, lower limit
  {
    method: 'POST',
    path: /^\/api\/categories\/[^/]+\/items\/[^/]+\/check$/,
    limit: 'CHECK_LIMIT'
  },
  {
    method: 'POST',
    path: /^\/api\/counts$/,
    limit: 'API_LIMIT',
    read: readCount
  }
]

/** Both limits in cloudflare.config.ts count over this many seconds. */
const LIMIT_PERIOD = 60
const PRODUCTS_PER_REQUEST = 20

/** Built here from scratch, so no header of the backend gets out. */
function reply(
  body: BodyInit | null,
  status: number,
  headers?: Record<string, string>
) {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'application/json',
      // Prices change, and an error must not outlive its cause
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'x-robots-tag': 'noindex',
      ...headers
    }
  })
}

function problem(
  status: number,
  detail: string,
  headers?: Record<string, string>
) {
  return reply(JSON.stringify({ detail }), status, headers)
}

/**
 * Who a request counts for. Cloudflare sets the address, a visitor cannot
 * change it. An IPv6 visitor has a whole /64 network to pick addresses from, so
 * that network counts as one. Requests without an address share one limit.
 */
export function visitorKey(address: string | null) {
  if (!address) return 'unknown'
  if (address.includes('.')) return address.slice(address.lastIndexOf(':') + 1)
  const [start, end] = address
    .split('::')
    .map((part) => part.split(':').filter(Boolean))
  const zeros = end ? 8 - start.length - end.length : 0
  return [...start, ...Array<string>(zeros).fill('0'), ...(end ?? [])]
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(':')
}

/** A list of 100 products counts as much as five pages of 20. */
function weight(url: URL) {
  const products = Number(url.searchParams.get('limit'))
  return products > PRODUCTS_PER_REQUEST && products <= 100
    ? Math.ceil(products / PRODUCTS_PER_REQUEST)
    : 1
}

export function isApiPath(pathname: string) {
  return pathname === '/api' || pathname.startsWith('/api/')
}

/** Passes a request on to the catalog, which has no public address of its own. */
export async function handleApi(request: Request, env: ApiEnv) {
  const url = new URL(request.url)
  const path = url.pathname.replace(/\/$/, '')
  const routes = ROUTES.filter((entry) => entry.path.test(path))
  if (routes.length === 0) return problem(404, 'Not found.')
  const route = routes.find((entry) => entry.method === request.method)
  if (!route) {
    return problem(405, 'Method not allowed.', {
      allow: routes.map((entry) => entry.method).join(', ')
    })
  }

  const { success } = await env[route.limit].limit({
    key: visitorKey(request.headers.get('cf-connecting-ip')),
    delta: weight(url)
  })
  if (!success) {
    // Shows up in Workers Logs. Leave the visitor's address out.
    console.warn({ event: 'rate_limited', limit: route.limit, path })
    return problem(
      429,
      'Too many requests. Please wait a minute and try again.',
      { 'retry-after': String(LIMIT_PERIOD) }
    )
  }

  const sent = await route.read?.(request, env)
  if (sent && 'status' in sent) return reply(null, sent.status)

  // No header of the visitor is passed on: the catalog needs none of them
  const response = await env.CATALOG.fetch(
    CATALOG_ORIGIN + url.pathname + url.search,
    { method: route.method, body: sent?.body }
  ).catch(() => null)
  if (!response || response.status >= 500) {
    return problem(502, 'The catalog is not available right now.')
  }
  return reply(response.body, response.status)
}
