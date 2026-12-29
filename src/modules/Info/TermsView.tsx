import { ORDER_NOTE, PRICE_NOTE } from '../StoreOffers/priceText.ts'

export function TermsView() {
  return (
    <main className="page">
      <header className="page-header">
        <h1>Terms</h1>
        <p>Marketplace is an informational catalog.</p>
      </header>
      <p>
        Product details and prices on this site are for information. Prices and
        availability are indicative and can change.
      </p>
      <p>
        The list of stores for a product shows the stores that have it in stock.{' '}
        {ORDER_NOTE}
      </p>
      <p>{PRICE_NOTE} Check the total with the store before you buy.</p>
      <p>
        Marketplace does not sell products, take payment, or process orders. A
        purchase, if you make one, happens somewhere else.
      </p>
      <p>
        Find deal opens a Google search. Search results are provided by Google,
        not by Marketplace.
      </p>
      <p>Brand and product names belong to their owners.</p>
    </main>
  )
}
