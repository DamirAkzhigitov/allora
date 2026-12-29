import type { APIRequestContext, BrowserContext } from '@playwright/test'
import { STUB_URL } from './addresses.ts'
import { expect, test } from './test.ts'

// Counts are the same for all tests that run at once, so each test here has a
// product that no other test opens.

/** Browsers that a program drives are not counted. Look like one that is not. */
async function pretendToBeAShopper(context: BrowserContext) {
  await context.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'webdriver', {
      get: () => false
    })
  })
}

async function countsOf(request: APIRequestContext, item: string) {
  const response = await request.get(`${STUB_URL}/counts`)
  const counts = (await response.json()) as { item: string }[]
  return counts.filter((count) => count.item === item)
}

test('a shown list and an opened store reach the catalog once', async ({
  page,
  context,
  request
}) => {
  const item = 'testvision-15'
  const shown = { event: 'shown', category: 'tv', item }
  const click = { event: 'click', category: 'tv', item, offer: `${item}-b` }
  await pretendToBeAShopper(context)

  await page.goto(`/categories/tv/items/${item}`)
  await expect.poll(() => countsOf(request, item)).toEqual([shown])

  const opened = context.waitForEvent('page')
  await page.getByRole('link', { name: /Demo Store B/ }).click()
  const store = await opened
  // The page that sent the count is gone right after the click
  await page.close()
  await store.waitForLoadState()
  expect(new URL(store.url()).searchParams.get('utm_source')).toBe('agoralane')
  await expect.poll(() => countsOf(request, item)).toEqual([shown, click])

  // A reload forgets what was sent, so here the server finds the repeat
  const again = await context.newPage()
  const answer = again.waitForResponse(/\/api\/counts\//)
  await again.goto(`/categories/tv/items/${item}`)
  expect((await answer).status()).toBe(204)
  expect(await countsOf(request, item)).toEqual([shown, click])
})

test('nothing is sent after counting is switched off', async ({
  page,
  context,
  request
}) => {
  const item = 'testvision-14'
  await pretendToBeAShopper(context)
  await page.goto('/privacy')
  await page.getByLabel('Do not count my visits in this browser').check()

  const sent: string[] = []
  page.on('request', (entry) => sent.push(new URL(entry.url()).pathname))
  await page.goto(`/categories/tv/items/${item}`)
  await expect(page.getByRole('link', { name: /Demo Store B/ })).toBeVisible()
  await page.goto('/privacy')
  await expect(
    page.getByLabel('Do not count my visits in this browser')
  ).toBeChecked()
  expect(sent).not.toContain('/api/counts/')
  expect(await countsOf(request, item)).toEqual([])
})
