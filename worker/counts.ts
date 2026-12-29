import { visitorKey, type ApiEnv } from './api.ts'

const MAX_BYTES = 1000

/** Every browser starts with "Mozilla/", bots add "compatible;". CUBOT is a phone. */
const NOT_A_SHOPPER =
  /^(?!mozilla\/)|compatible;|(?<!cu)bot|crawl|spider|headless|lighthouse|pagespeed|preview/i

/** The body as text, or null when it is too long. It stops reading at the limit. */
async function shortText(request: Request) {
  const decoder = new TextDecoder()
  let text = ''
  let bytes = 0
  for await (const chunk of request.body ?? []) {
    bytes += chunk.byteLength
    if (bytes > MAX_BYTES) return null
    text += decoder.decode(chunk, { stream: true })
  }
  return text + decoder.decode()
}

/** Keeps only the known fields, so nothing else a browser sends gets further. */
function parseCount(text: string) {
  let input: Record<string, unknown> | null
  try {
    input = JSON.parse(text) as Record<string, unknown> | null
  } catch {
    return null
  }
  const { event, category, item, offer } = input ?? {}
  const values = event === 'click' ? [category, item, offer] : [category, item]
  return ['shown', 'click', 'find_deal'].includes(String(event)) &&
    values.every((value) => typeof value === 'string' && value !== '')
    ? JSON.stringify({ event, category, item, offer })
    : null
}

/**
 * Decides whether a count goes on to the catalog: its body, or the status to
 * answer with instead. Bots and repeats get 204 like everyone else.
 *
 * To recognise a repeat, the visitor's address, their browser's name and the
 * count are turned into a code. Cloudflare's request counter holds it for about
 * a minute. It is not stored in our database, logged or passed on.
 */
export async function readCount(
  request: Request,
  env: Pick<ApiEnv, 'REPEAT_LIMIT'>
): Promise<{ body: string } | { status: number }> {
  // Another site could otherwise make its own visitors send counts
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return { status: 403 }
  }
  const browser = request.headers.get('user-agent') ?? ''
  if (NOT_A_SHOPPER.test(browser)) return { status: 204 }

  const text = await shortText(request)
  if (text === null) return { status: 413 }
  const body = parseCount(text)
  if (body === null) return { status: 400 }

  const visitor = visitorKey(request.headers.get('cf-connecting-ip'))
  const code = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify([visitor, browser, body]))
  )
  const { success } = await env.REPEAT_LIMIT.limit({
    key: Array.from(new Uint8Array(code), (byte) =>
      byte.toString(16).padStart(2, '0')
    ).join('')
  })
  return success ? { body } : { status: 204 }
}
