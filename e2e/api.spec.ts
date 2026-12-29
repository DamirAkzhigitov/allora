import { expect, newVisitor, test } from './test.ts'

const list = '/api/categories/tv/items/?limit=100'

test('the API answers on the address of the site', async ({ request }) => {
  const response = await request.get(list, { headers: newVisitor() })
  expect(response.status()).toBe(200)
  expect(response.headers()['cache-control']).toBe('no-store')
  expect((await response.json()).items).toHaveLength(26)

  const everything = await request.get('/api/categories/tv/items/')
  expect(everything.status()).toBe(400)
})

test('copying in bulk is stopped, reading pages is not', async ({
  request
}) => {
  const headers = newVisitor()
  const statuses: number[] = []
  // The count starts again every minute, which may happen once in between
  while (statuses.length < 60 && !statuses.includes(429)) {
    statuses.push((await request.get(list, { headers })).status())
  }
  expect(statuses.length).toBeGreaterThan(20)
  expect(statuses.at(-1)).toBe(429)

  const page = await request.get('/categories/tv', { headers })
  expect(page.status()).toBe(200)
  expect(await page.text()).toContain('Mockbeam Projector 01')

  const other = await request.get(list, { headers: newVisitor() })
  expect(other.status()).toBe(200)
})
