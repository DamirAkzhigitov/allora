// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../../test/renderApp.tsx'
import { ORDER_NOTE, PRICE_NOTE } from '../StoreOffers/priceText.ts'

describe.each(['/terms', '/how-it-works'])('price facts on %s', (url) => {
  it('says what a price includes and how stores are ordered', () => {
    renderApp(url)
    const text = screen.getByRole('main').textContent
    expect(text).toContain(PRICE_NOTE)
    expect(text).toContain(ORDER_NOTE)
  })
})
