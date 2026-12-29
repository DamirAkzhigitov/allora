import { describe, expect, it, vi } from 'vitest'
import { visitorKey, type ApiEnv } from './api.ts'
import worker from './index.ts'

const list = '/api/categories/tv/items/?limit=20'
const check = '/api/categories/tv/items/beam-one/check/'

type Options = {
  init?: RequestInit
  answer?: () => Response | Promise<Response>
  /** How much of each limit is left. */
  left?: number
}

/** Sends one request to the storefront and records what it does with it. */
async function call(
  path: string,
  { init, answer = () => Response.json({ ok: true }), left = 1 }: Options = {}
) {
  const passedOn: Request[] = []
  const counted: { limit: string; key: string; delta?: number }[] = []
  const limiter = (limit: string): ApiEnv['API_LIMIT'] => ({
    async limit(options) {
      counted.push({ limit, ...options })
      return { success: left > 0 }
    }
  })
  const response = await worker.fetch(
    new Request(`https://shop.test${path}`, init),
    {
      ASSETS: {
        fetch: () => Promise.reject(new Error('The API must not open a page'))
      },
      CATALOG: {
        async fetch(input, requestInit) {
          passedOn.push(new Request(input, requestInit))
          return answer()
        }
      },
      API_LIMIT: limiter('API_LIMIT'),
      CHECK_LIMIT: limiter('CHECK_LIMIT'),
      REPEAT_LIMIT: limiter('REPEAT_LIMIT')
    }
  )
  return { response, passedOn, counted }
}

function from(address: string): RequestInit {
  return { headers: { 'cf-connecting-ip': address } }
}

describe('passing requests on', () => {
  it.each([
    ['GET', '/api/health'],
    ['GET', '/api/health/'],
    ['GET', '/api/categories/tv/filters/'],
    ['GET', '/api/categories/tv/items/?limit=20&resolution=UHD+4K&color=a%26b'],
    ['GET', '/api/categories/tv/items/beam-one/'],
    ['GET', '/api/categories/tv/items/caf%C3%A9'],
    ['POST', check]
  ])('sends %s %s to the catalog', async (method, path) => {
    const { response, passedOn } = await call(path, { init: { method } })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
    expect(passedOn.map((request) => [request.method, request.url])).toEqual([
      [method, `https://catalog.internal${path}`]
    ])
  })

  it('keeps what the visitor sent out of the catalog request', async () => {
    const { passedOn } = await call(check, {
      init: {
        method: 'POST',
        body: 'anything',
        headers: {
          cookie: 'a=b',
          authorization: 'Bearer x',
          origin: 'https://other.test',
          'cf-connecting-ip': '203.0.113.7'
        }
      }
    })
    expect([...passedOn[0].headers]).toEqual([])
    expect(await passedOn[0].text()).toBe('')
  })

  it.each([200, 400, 404])('keeps status %i and the body', async (status) => {
    const { response } = await call(list, {
      answer: () => Response.json({ detail: 'As it was.' }, { status })
    })
    expect(response.status).toBe(status)
    expect(await response.json()).toEqual({ detail: 'As it was.' })
  })

  it('sends none of the headers of the catalog', async () => {
    const { response } = await call(list, {
      answer: () =>
        Response.json(
          {},
          {
            headers: {
              'cache-control': 'public, max-age=86400',
              'access-control-allow-origin': '*',
              'set-cookie': 'a=b',
              'x-internal': 'secret'
            }
          }
        )
    })
    expect(Object.fromEntries(response.headers)).toEqual({
      'content-type': 'application/json',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'x-robots-tag': 'noindex'
    })
  })

  it.each([
    ['fails', () => new Response('SQL error in table offers', { status: 500 })],
    ['cannot be reached', () => Promise.reject(new Error('no such service'))]
  ])('gives no details when the catalog %s', async (_name, answer) => {
    const { response } = await call(list, { answer })
    expect(response.status).toBe(502)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toEqual({
      detail: 'The catalog is not available right now.'
    })
  })
})

describe('what the API does not have', () => {
  it.each([
    '/api',
    '/api/',
    '/api/admin',
    '/api/categories',
    '/api/categories/tv',
    '/api/categories/tv/items/beam-one/offers',
    '/api/categories/tv/items/beam-one/check/again',
    '/api//health',
    '/api/health//',
    '/api/v2/health'
  ])('answers 404 for %s without asking the catalog', async (path) => {
    for (const method of ['GET', 'POST']) {
      const { response, passedOn } = await call(path, { init: { method } })
      expect(response.status).toBe(404)
      expect(await response.json()).toEqual({ detail: 'Not found.' })
      expect(passedOn).toEqual([])
    }
  })

  it.each([
    ['POST', list, 'GET'],
    ['PUT', '/api/categories/tv/items/beam-one/', 'GET'],
    ['PATCH', '/api/categories/tv/filters/', 'GET'],
    ['DELETE', '/api/categories/tv/items/beam-one/', 'GET'],
    ['HEAD', '/api/health/', 'GET'],
    ['OPTIONS', list, 'GET'],
    ['GET', check, 'POST'],
    ['DELETE', check, 'POST'],
    ['GET', '/api/counts/', 'POST']
  ])('answers 405 for %s %s', async (method, path, allow) => {
    const { response, passedOn } = await call(path, { init: { method } })
    expect(response.status).toBe(405)
    expect(response.headers.get('allow')).toBe(allow)
    expect(passedOn).toEqual([])
  })
})

describe('limits', () => {
  it('counts reading and the live check separately for each visitor', async () => {
    const visitor = from('203.0.113.7')
    const key = '203.0.113.7'
    expect((await call(list, { init: visitor })).counted).toEqual([
      { limit: 'API_LIMIT', key, delta: 1 }
    ])
    expect(
      (await call(check, { init: { ...visitor, method: 'POST' } })).counted
    ).toEqual([{ limit: 'CHECK_LIMIT', key, delta: 1 }])
  })

  it.each([
    ['limit=1', 1],
    ['limit=20', 1],
    ['limit=21', 2],
    ['limit=100', 5],
    // The catalog refuses these, so they cost no more than any other request
    ['limit=101', 1],
    ['limit=-5', 1],
    ['limit=many', 1],
    ['', 1]
  ])('counts a list with "%s" as %i', async (query, delta) => {
    const { counted } = await call(`/api/categories/tv/items/?${query}`)
    expect(counted).toMatchObject([{ delta }])
  })

  it.each([
    ['API_LIMIT', 'GET', '/api/categories/tv/items/'],
    ['CHECK_LIMIT', 'POST', check]
  ])('stops a visitor who is over %s', async (limit, method, path) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { response, passedOn } = await call(path, {
      init: { ...from('203.0.113.7'), method },
      left: 0
    })

    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).toBe('60')
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toEqual({
      detail: 'Too many requests. Please wait a minute and try again.'
    })
    expect(passedOn).toEqual([])

    // The log is what the traffic alert counts. It must not name the visitor.
    expect(warn.mock.calls).toEqual([
      [{ event: 'rate_limited', limit, path: path.replace(/\/$/, '') }]
    ])
  })
})

describe('visitorKey', () => {
  it.each([
    ['203.0.113.7', '203.0.113.7'],
    ['::ffff:203.0.113.7', '203.0.113.7'],
    ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2'],
    ['2001:db8:1:2::9', '2001:db8:1:2'],
    ['2001:0db8:0001:0002::', '2001:db8:1:2'],
    ['2001:db8::1', '2001:db8:0:0'],
    ['::1', '0:0:0:0']
  ])('counts %s as %s', (address, key) => {
    expect(visitorKey(address)).toBe(key)
  })

  it.each([null, ''])(
    'puts everyone without an address together',
    (address) => {
      expect(visitorKey(address)).toBe('unknown')
    }
  )
})
