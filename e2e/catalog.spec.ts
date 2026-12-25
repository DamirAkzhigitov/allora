import type { Locator, Page } from '@playwright/test'
import { expect, test } from './test.ts'

/** Each product card has exactly one of these links. */
function findDealLinks(page: Page) {
  return page.getByRole('link', { name: 'Find deal' })
}

/**
 * Not locator.check(): it wants the box to change at once, and here the box
 * follows the address, which changes a moment after the click.
 */
async function tick(checkbox: Locator) {
  await checkbox.click()
  await expect(checkbox).toBeChecked()
}

test('main path from home to a Google search', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'TV & video' }).click()

  await expect(page).toHaveURL('/categories/tv')
  await expect(page).toHaveTitle('TV & video | Marketplace')
  await expect(findDealLinks(page)).toHaveCount(20)

  await tick(page.getByRole('checkbox', { name: 'Projectors' }))
  await expect(findDealLinks(page)).toHaveCount(10)

  await tick(page.getByRole('checkbox', { name: 'UHD 4K' }))
  await expect(page).toHaveURL(
    '/categories/tv?subcategory=projector&resolution=UHD+4K'
  )
  await expect(findDealLinks(page)).toHaveCount(3)

  await page.getByRole('link', { name: 'Mockbeam Projector 05' }).click()
  await expect(page).toHaveURL('/categories/tv/items/mockbeam-05')
  await expect(page).toHaveTitle('Mockbeam Projector 05 | Marketplace')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Mockbeam Projector 05' })
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: '750.00 EUR' })).toBeVisible()

  // Only read the address: opening it would leave the machine
  const findDeal = findDealLinks(page)
  await expect(findDeal).toHaveAttribute('target', '_blank')
  const target = new URL((await findDeal.getAttribute('href')) ?? '')
  expect(target.origin + target.pathname).toBe('https://www.google.com/search')
  expect(target.searchParams.get('q')).toBe('Mockbeam Projector 05 Cyprus')
})

test('filters and sorting survive a reload', async ({ page }) => {
  await page.goto('/categories/tv')
  await tick(page.getByRole('checkbox', { name: 'Televisions' }))
  await tick(page.getByRole('checkbox', { name: 'Available now' }))
  await tick(page.getByRole('checkbox', { name: 'wifi' }))
  await tick(page.getByRole('checkbox', { name: 'bluetooth' }))
  await page.getByRole('textbox', { name: 'from' }).fill('40')
  await page.getByRole('textbox', { name: 'from' }).press('Enter')
  await page.getByRole('button', { name: 'Price: High to Low' }).click()

  async function expectFilteredPage() {
    // Of televisions 10 to 16, 12 and 16 are out of stock, 12 and 15 lack Bluetooth
    await expect(page.getByRole('heading', { name: /^Testvision/ })).toHaveText(
      [
        'Testvision TV 14',
        'Testvision TV 13',
        'Testvision TV 11',
        'Testvision TV 10'
      ]
    )
    for (const name of ['Televisions', 'Available now', 'wifi', 'bluetooth']) {
      await expect(page.getByRole('checkbox', { name })).toBeChecked()
    }
    await expect(
      page.getByRole('checkbox', { name: 'voice control' })
    ).not.toBeChecked()
    await expect(page.getByRole('textbox', { name: 'from' })).toHaveValue('40')
    await expect(
      page.getByRole('button', { name: 'Price: High to Low' })
    ).toHaveAttribute('aria-pressed', 'true')
  }

  await expectFilteredPage()
  await page.reload()
  await expectFilteredPage()
})

test('the back button restores the previous filters', async ({ page }) => {
  const projectors = page.getByRole('checkbox', { name: 'Projectors' })
  const portable = page.getByRole('checkbox', { name: 'Yes' })

  await page.goto('/categories/tv')
  await tick(projectors)
  await tick(portable)
  await expect(findDealLinks(page)).toHaveCount(4)
  await page.getByRole('link', { name: 'Mockbeam Projector 01' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Mockbeam Projector 01' })
  ).toBeVisible()

  await page.goBack()
  await expect(portable).toBeChecked()
  await expect(findDealLinks(page)).toHaveCount(4)

  await page.goBack()
  await expect(portable).not.toBeChecked()
  await expect(projectors).toBeChecked()
  await expect(findDealLinks(page)).toHaveCount(10)

  await page.goBack()
  await expect(page).toHaveURL('/categories/tv')
  await expect(projectors).not.toBeChecked()
  await expect(findDealLinks(page)).toHaveCount(20)
})

test('paging through a category', async ({ page }) => {
  const pager = page.getByRole('navigation', { name: 'Catalog pages' })
  const previous = pager.getByRole('button', { name: 'Previous' })
  const next = pager.getByRole('button', { name: 'Next' })
  const firstItem = page.getByRole('link', { name: 'Mockbeam Projector 01' })
  const lastItem = page.getByRole('link', { name: 'Testvision TV 16' })

  await page.goto('/categories/tv')
  await expect(pager).toContainText('1–20 of 26')
  await expect(previous).toBeDisabled()
  await expect(firstItem).toBeVisible()
  await expect(lastItem).toBeHidden()

  await next.click()
  await expect(pager).toContainText('21–26 of 26')
  await expect(page).toHaveURL('/categories/tv?offset=20')
  await expect(findDealLinks(page)).toHaveCount(6)
  await expect(lastItem).toBeVisible()
  await expect(firstItem).toBeHidden()
  await expect(next).toBeDisabled()

  await previous.click()
  await expect(pager).toContainText('1–20 of 26')
  await expect(page).toHaveURL('/categories/tv')
  await expect(firstItem).toBeVisible()

  // A new filter starts again from the first page
  await next.click()
  await expect(pager).toContainText('21–26 of 26')
  await tick(page.getByRole('checkbox', { name: 'Available now' }))
  await expect(pager).toContainText('1–20 of 21')
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('filters open and close', async ({ page }) => {
    const toggle = page.getByRole('button', { name: 'Filters', exact: true })
    const filters = page.getByRole('complementary', { name: 'Catalog filters' })

    await page.goto('/categories/tv')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(filters).toBeHidden()

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(filters).toBeVisible()
    await tick(filters.getByRole('checkbox', { name: 'Projectors' }))

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(filters).toBeHidden()
    await expect(findDealLinks(page)).toHaveCount(10)
  })
})
