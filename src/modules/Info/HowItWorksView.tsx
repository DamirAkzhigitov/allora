import { Link } from 'react-router';

export function HowItWorksView() {
    return (
        <main className="page">
            <header className="page-header">
                <h1>How it works</h1>
                <p>Three steps from the catalog to a web search.</p>
            </header>
            <ol className="page-steps">
                <li>
                    <h2>Browse a category</h2>
                    <p>
                        Start from the category list and open a product that matches what you need.
                    </p>
                </li>
                <li>
                    <h2>Open a product</h2>
                    <p>
                        Read the product details and indicative prices. Prices can change, and
                        Marketplace does not sell the product.
                    </p>
                </li>
                <li>
                    <h2>Find a deal</h2>
                    <p>
                        Find deal opens a Google search for that product in Cyprus, so you can check
                        current offers yourself.
                    </p>
                </li>
            </ol>
            <p>
                <Link className="page-back" to="/#categories">
                    Browse categories
                </Link>
            </p>
        </main>
    );
}
