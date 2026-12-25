import { describe, expect, it } from 'vitest'
import { findDealUrl } from './findDeal.ts'

function searchText(title: string, brand: string) {
  return new URL(findDealUrl({ title, brand })).searchParams.get('q')
}

describe('findDealUrl', () => {
  it('opens a Google search for Cyprus', () => {
    const url = new URL(findDealUrl({ title: 'EB-W06', brand: 'Epson' }))
    expect(url.origin + url.pathname).toBe('https://www.google.com/search')
    expect(url.searchParams.get('gl')).toBe('cy')
    expect(url.searchParams.get('q')).toBe('Epson EB-W06 Cyprus')
  })

  it.each(['Epson', 'EPSON', ' epson '])(
    'does not repeat brand "%s" when the title starts with it',
    (brand) => {
      expect(searchText('Epson EB-W06', brand)).toBe('Epson EB-W06 Cyprus')
    }
  )

  it.each(['', '  '])('searches by title when the brand is "%s"', (brand) => {
    expect(searchText('EB-W06', brand)).toBe('EB-W06 Cyprus')
  })

  it('searches by brand when the title is empty', () => {
    expect(searchText(' ', 'Epson')).toBe('Epson Cyprus')
  })

  it('keeps special characters in the search text', () => {
    expect(searchText('50" TV & stand #2 + 100%', 'B&O')).toBe(
      'B&O 50" TV & stand #2 + 100% Cyprus'
    )
  })
})
