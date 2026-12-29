import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RateLimit } from './api.ts'
import worker from './index.ts'

const site = 'https://shop.test'
const path = '/api/counts/'
const chrome =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'
const shown = { event: 'shown', category: 'tv', item: 'beam-one' }

afterEach(() => vi.useRealTimers())

/** Counts the way Cloudflare does: so many per key and minute. */
function limiter(limit: number) {
  const keys: string[] = []
  const until = new Map<string, { used: number; ends: number }>()
  const binding: RateLimit = {
    async limit({ key }) {
      keys.push(key)
      const old = until.get(key)
      const entry =
        old && old.ends > Date.now() ? old : { used: 0, ends: Date.now() + 6e4 }
      entry.used += 1
      until.set(key, entry)
      return { success: entry.used <= limit }
    }
  }
  return { binding, keys }
}

/** A storefront that remembers visitors and what it passed on to the catalog. */
function storefront(answer = () => new Response(null, { status: 204 })) {
  const passedOn: Request[] = []
  const repeats = limiter(1)
  const env = {
    ASSETS: {
      fetch: () => Promise.reject(new Error('The API must not open a page'))
    },
    CATALOG: {
      async fetch(input: RequestInfo | URL, init?: RequestInit) {
        passedOn.push(new Request(input, init))
        return answer()
      }
    },
    API_LIMIT: limiter(120).binding,
    CHECK_LIMIT: limiter(10).binding,
    REPEAT_LIMIT: repeats.binding
  }
  function send(
    body: unknown = shown,
    headers: Record<string, string | undefined> = {}
  ) {
    const all = {
      origin: site,
      'user-agent': chrome,
      'cf-connecting-ip': '203.0.113.7',
      ...headers
    }
    const known = Object.entries(all).filter(
      (entry): entry is [string, string] => entry[1] !== undefined
    )
    return worker.fetch(
      new Request(site + path, {
        method: 'POST',
        headers: known,
        body: typeof body === 'string' ? body : JSON.stringify(body)
      }),
      env
    )
  }
  return { send, passedOn, repeatKeys: repeats.keys }
}

describe('counts', () => {
  it.each([
    shown,
    { event: 'click', category: 'tv', item: 'beam-one', offer: '12' },
    { event: 'find_deal', category: 'tv', item: 'beam-one' }
  ])('passes on %j', async (count) => {
    const { send, passedOn } = storefront()
    const response = await send(count)
    expect(response.status).toBe(204)
    expect(await response.text()).toBe('')
    expect(passedOn).toHaveLength(1)
    expect(passedOn[0].method).toBe('POST')
    expect(passedOn[0].url).toBe('https://catalog.internal/api/counts/')
    expect(await passedOn[0].json()).toEqual(count)
  })

  it('passes on and logs nothing about the visitor', async () => {
    const logs = (['log', 'info', 'warn', 'error'] as const).map((level) =>
      vi.spyOn(console, level)
    )
    const { send, passedOn, repeatKeys } = storefront()
    await send(
      { ...shown, ip: '203.0.113.7', visitor: 'visitor-42' },
      { cookie: 'id=visitor-42', referer: `${site}/visitor-42` }
    )
    expect(await passedOn[0].text()).toBe(JSON.stringify(shown))
    expect([...passedOn[0].headers.keys()]).toEqual(['content-type'])
    // Only a code goes to the request counter, not the address
    expect(repeatKeys).toEqual([expect.stringMatching(/^[0-9a-f]{64}$/)])
    for (const log of logs) expect(log).not.toHaveBeenCalled()
  })

  it('keeps the answer of the catalog', async () => {
    const { send } = storefront(() =>
      Response.json({ detail: 'Not found.' }, { status: 404 })
    )
    const response = await send()
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ detail: 'Not found.' })
  })
})

describe('repeats', () => {
  it('counts the same thing once a minute for one visitor', async () => {
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-12-01T10:00:00Z')
    })
    const { send, passedOn } = storefront()
    for (let i = 0; i < 3; i += 1) expect((await send()).status).toBe(204)
    expect(passedOn).toHaveLength(1)

    vi.setSystemTime(new Date('2026-12-01T10:01:00Z'))
    await send()
    expect(passedOn).toHaveLength(2)
  })

  it('does not take different things or people for a repeat', async () => {
    const { send, passedOn } = storefront()
    const click = { ...shown, event: 'click', offer: '1' }
    await send(shown)
    await send({ ...shown, item: 'beam-two' })
    await send(click)
    await send({ ...click, offer: '2' })
    await send(shown, { 'cf-connecting-ip': '203.0.113.8' })
    // Two people behind one address, with different browsers
    await send(shown, { 'user-agent': `${chrome} Edg/143.0.0.0` })
    expect(passedOn).toHaveLength(6)
  })

  it('is not fooled by extra fields, spaces or a new IPv6 address', async () => {
    const { send, passedOn } = storefront()
    await send(shown, { 'cf-connecting-ip': '2001:db8:1:2::1' })
    await send({ x: 1, ...shown }, { 'cf-connecting-ip': '2001:db8:1:2::2' })
    await send(JSON.stringify(shown, null, 2), {
      'cf-connecting-ip': '2001:db8:1:2::3'
    })
    expect(passedOn).toHaveLength(1)
  })
})

describe('what is not counted', () => {
  it.each([
    ['no name', undefined],
    ['curl', 'curl/8.7.1'],
    ['a script', 'python-requests/2.32'],
    [
      'Google',
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/143.0.0.0 Safari/537.36'
    ],
    [
      'Google on a phone',
      'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36 (compatible; GoogleOther)'
    ],
    [
      'Apple',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.1 Safari/605.1.15 (Applebot/0.1)'
    ],
    ['a hidden browser', chrome.replace('Chrome', 'HeadlessChrome')],
    ['a link preview', 'facebookexternalhit/1.1']
  ])('leaves out %s, with the usual answer', async (_name, agent) => {
    const { send, passedOn } = storefront()
    const response = await send(shown, { 'user-agent': agent })
    expect(response.status).toBe(204)
    expect(passedOn).toEqual([])
  })

  it.each([
    'Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0',
    'Mozilla/5.0 (Linux; Android 13; CUBOT NOTE 50) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'
  ])('counts the browser %s', async (agent) => {
    const { send, passedOn } = storefront()
    await send(shown, { 'user-agent': agent })
    expect(passedOn).toHaveLength(1)
  })

  it.each([undefined, 'null', 'https://other.test', 'http://shop.test'])(
    'refuses a count from the page %s',
    async (origin) => {
      const { send, passedOn } = storefront()
      expect((await send(shown, { origin })).status).toBe(403)
      expect(passedOn).toEqual([])
    }
  )

  it.each([
    '',
    'shown',
    'null',
    '[]',
    { event: 'sale', category: 'tv', item: 'beam-one' },
    { event: 'shown', category: 'tv' },
    { event: 'shown', category: 'tv', item: '' },
    { event: 'shown', category: 'tv', item: 5 },
    { event: ['shown'], category: 'tv', item: {} },
    { event: 'click', category: 'tv', item: 'beam-one' }
  ])('refuses %j', async (body) => {
    const { send, passedOn, repeatKeys } = storefront()
    expect((await send(body)).status).toBe(400)
    expect(passedOn).toEqual([])
    expect(repeatKeys).toEqual([])
  })

  it('stops reading a body that is too long', async () => {
    const { send, passedOn } = storefront()
    const fits = { ...shown, item: 'x'.repeat(900) }
    expect((await send(fits)).status).toBe(204)
    const response = await send({ ...shown, item: 'x'.repeat(5000) })
    expect(response.status).toBe(413)
    expect(passedOn).toHaveLength(1)
  })

  it('uses the request limit of the API', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { send, passedOn } = storefront()
    const statuses: number[] = []
    for (let i = 0; i < 121; i += 1) {
      statuses.push((await send({ ...shown, item: `beam-${i}` })).status)
    }
    expect(statuses.at(-2)).toBe(204)
    expect(statuses.at(-1)).toBe(429)
    expect(passedOn).toHaveLength(120)
  })
})
