import { Link } from 'react-router';

export function SiteFooter() {
    return (
        <footer className="site-footer">
            <div className="site-footer-inner">
                <p>
                    Marketplace is an independent catalog of products and indicative prices in
                    Cyprus. We do not sell products, take payment, or deliver orders.
                </p>
                <nav className="site-nav" aria-label="Footer">
                    <Link to="/#categories">Categories</Link>
                    <Link to="/how-it-works">How it works</Link>
                    <Link to="/about">About</Link>
                    <Link to="/privacy">Privacy</Link>
                    <Link to="/terms">Terms</Link>
                </nav>
                <p className="site-footer-copy">© 2026 Marketplace</p>
            </div>
        </footer>
    );
}
