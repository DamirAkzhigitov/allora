import { CountingSwitch } from './CountingSwitch.tsx'
import './PrivacyView.css'

export function PrivacyView() {
  return (
    <main className="page privacy">
      <header className="page-header">
        <h1>Privacy</h1>
        <p>What this site stores, and what happens when you leave it.</p>
      </header>
      <p>
        Marketplace does not ask you to create an account. The site stores your
        light or dark theme choice in your browser so the next visit can use the
        same setting.
      </p>
      <h2>What we count</h2>
      <p>
        We count how often the stores of a product are shown, how often a link
        to a store is opened, and how often Find deal is opened. We keep one
        total per day for each product and store, for example “12 clicks on 5
        May”. A store can get a monthly report with its own totals.
      </p>
      <h2>What we do not keep</h2>
      <p>
        The totals say nothing about you, and we use no cookies to count. We do
        not save your internet address (IP), a visitor number, your device, the
        time of a click, or which pages you looked at. Our server uses your
        address and the name of your browser only to limit how many requests one
        visitor can send in a minute, and to leave out repeated clicks.
      </p>
      <CountingSwitch />
      <p className="privacy-note">
        This choice is stored in your browser only. It is lost when you clear
        the data of this site.
      </p>
      <h2>Other sites</h2>
      <p>
        A store in a price list opens that store&apos;s own website in a new
        tab, and Find deal opens a Google search. These are separate sites with
        their own privacy policies. Marketplace does not control them. The link
        to a store says that you came from this site, and nothing else about
        you.
      </p>
    </main>
  )
}
