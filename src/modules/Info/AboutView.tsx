import './AboutView.css'
import { owner, type OwnerDetails } from './owner.ts'

export function AboutView({ details = owner }: { details?: OwnerDetails }) {
  const { founderName, background, photo, city, phone, partnersEmail } = details
  const hasContact = Boolean(city || phone || partnersEmail)

  return (
    <main className="page about">
      <header className="page-header">
        <h1>About Marketplace</h1>
        <p>
          An independent catalog of products and indicative prices in Cyprus.
        </p>
      </header>
      <p>
        Marketplace is a catalog for shoppers in Cyprus. It brings products sold
        by local stores into one place, so that you do not have to open each
        store's website in turn. You buy from a store.
      </p>
      <p>
        We do not sell products, take payment, arrange delivery, or handle
        returns.
      </p>

      <section>
        <h2>Who runs it</h2>
        {photo ? (
          <img className="about-photo" src={photo} alt={founderName} />
        ) : null}
        <p>
          {founderName
            ? `An independent project from Cyprus, founded and run by ${founderName}.`
            : 'An independent project from Cyprus, run by one person.'}
        </p>
        {background ? <p>{background}</p> : null}
      </section>

      <section>
        <h2>For stores</h2>
        <ul>
          <li>Joining is free. There is no exclusivity and no minimum term.</li>
          <li>
            A store's name, logo and link are shown only after the store agrees.
          </li>
          <li>
            Offers are listed by price. Any paid placement in the future will be
            labelled.
          </li>
          <li>
            We do not sell store data. In reports, a store sees only its own
            numbers.
          </li>
          <li>
            We answer and correct wrong information within one working day.
          </li>
          <li>
            A store can leave at any time. We remove it within two working days.
          </li>
        </ul>
      </section>

      <section>
        <h2>What works today</h2>
        <p>
          This is a demonstration version. You can browse categories, filter
          products, compare the prices of the stores that have a product in
          stock, and open the product on a store's website. When a store gives a
          discount, its old price is shown until the discount ends.
        </p>
        <p>
          When there is no store to open, Find deal starts a Google search for
          that product in Cyprus.
        </p>
        <p>
          We count how often a store's offers are shown and opened, as daily
          totals without data about visitors. A store can get a monthly report
          with its own totals.
        </p>
        <p>
          Some product information was read from public store pages. Stores and
          products with “Demo” in their name are made up.
        </p>
      </section>

      <section>
        <h2>What comes next</h2>
        <p>These are plans, not finished features.</p>
        <ul>
          <li>Stores in Cyprus that agree to be shown by name.</li>
          <li>Product files sent by the stores.</li>
          <li>The public launch, then apps for Android and iOS.</li>
        </ul>
      </section>

      {hasContact ? (
        <section>
          <h2>Contact</h2>
          <ul>
            {partnersEmail ? (
              <li>
                <a href={`mailto:${partnersEmail}`}>{partnersEmail}</a>
              </li>
            ) : null}
            {phone ? (
              <li>
                <a href={`tel:${phone.replace(/[^+\d]/g, '')}`}>{phone}</a>
              </li>
            ) : null}
            {city ? <li>{city}, Cyprus</li> : null}
          </ul>
        </section>
      ) : null}

      <p>
        Product and brand names on this site identify the catalog items. Those
        names belong to their owners. Marketplace is not affiliated with the
        brands named in the catalog.
      </p>
    </main>
  )
}
