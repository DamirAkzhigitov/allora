// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { AboutView } from './AboutView.tsx'
import { owner } from './owner.ts'

// The bracketed words used in the store document
const placeholder = /\[[^\]]*\]/

const filled = {
  founderName: 'Test Founder',
  background: 'Made-up background.',
  photo: '/test-photo.webp',
  city: 'Testville',
  phone: '+357 00 000000',
  partnersEmail: 'partners@example.test'
}

const empty = {
  founderName: '',
  background: '',
  photo: '',
  city: '',
  phone: '',
  partnersEmail: ''
}

describe('AboutView', () => {
  afterEach(cleanup)

  it('says who runs the site and how stores are treated', () => {
    render(<AboutView details={filled} />)

    screen.getByText(
      'An independent project from Cyprus, founded and run by Test Founder.'
    )
    screen.getByText('Made-up background.')
    screen.getByText(/Joining is free/)
    screen.getByText(/within one working day/)
    screen.getByText(/within two working days/)
    screen.getByText(/demonstration version/)
    expect(screen.getByRole('img', { name: 'Test Founder' })).toHaveProperty(
      'src',
      expect.stringContaining('/test-photo.webp')
    )
  })

  it('says what works today: prices, discounts, Find deal and reports', () => {
    render(<AboutView details={empty} />)

    screen.getByText(/compare the prices of the stores that have a product/)
    screen.getByText(/its old price is shown until the discount ends/)
    screen.getByText(/When there is no store to open, Find deal starts/)
    screen.getByText(/A store can get a monthly report with its own totals/)
    screen.getByText(/“Demo” in their name are made up/)
    // Stores that agreed, and all stores on the dev site, do have names
    expect(screen.queryByText(/without store names/)).toBeNull()
  })

  it('gives the contact details', () => {
    render(<AboutView details={filled} />)

    expect(
      screen
        .getByRole('link', { name: 'partners@example.test' })
        .getAttribute('href')
    ).toBe('mailto:partners@example.test')
    expect(
      screen.getByRole('link', { name: '+357 00 000000' }).getAttribute('href')
    ).toBe('tel:+35700000000')
    screen.getByText('Testville, Cyprus')
  })

  it('shows each contact detail on its own', () => {
    render(<AboutView details={{ ...empty, city: 'Testville' }} />)

    screen.getByRole('heading', { name: 'Contact' })
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('leaves out what is not filled in', () => {
    render(<AboutView details={empty} />)

    screen.getByText('An independent project from Cyprus, run by one person.')
    expect(screen.queryByRole('heading', { name: 'Contact' })).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.queryByText(/founded and run by/)).toBeNull()
  })

  it('never shows a placeholder with the details in the code', () => {
    const { container } = render(<AboutView />)

    expect(container.textContent).not.toMatch(placeholder)
    for (const value of Object.values(owner)) {
      expect(value).not.toMatch(placeholder)
    }
  })
})
