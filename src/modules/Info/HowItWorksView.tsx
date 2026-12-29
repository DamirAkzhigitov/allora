import { Link } from 'react-router'
import { ORDER_NOTE, PRICE_NOTE } from '../StoreOffers/priceText.ts'

export function HowItWorksView() {
  return (
    <main className="page">
      <header className="page-header">
        <h1>How it works</h1>
        <p>Three steps from the catalog to a store.</p>
      </header>
      <ol className="page-steps">
        <li>
          <h2>Browse a category</h2>
          <p>
            Start from the category list and open a product that matches what
            you need.
          </p>
        </li>
        <li>
          <h2>Open a product</h2>
          <p>
            Read the details and compare prices. The list shows the stores that
            have the product in stock. {ORDER_NOTE}
          </p>
          <p>
            {PRICE_NOTE} Prices can change, and Marketplace does not sell the
            product.
          </p>
        </li>
        <li>
          <h2>Go to the store</h2>
          <p>
            Choose a store to open the product on its own website. When there is
            no store to open, Find deal starts a Google search for that product
            in Cyprus.
          </p>
        </li>
      </ol>
      <p>
        <Link className="page-back" to="/#categories">
          Browse categories
        </Link>
      </p>
    </main>
  )
}
