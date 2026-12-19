import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { ThemeToggle } from '../ThemeToggle.tsx';

export function SiteHeader() {
    const location = useLocation();

    useEffect(() => {
        if (location.hash) {
            document.getElementById(location.hash.slice(1))?.scrollIntoView();
            return;
        }
        window.scrollTo(0, 0);
    }, [location.pathname, location.hash]);

    return (
        <header className="site-header">
            <div className="site-header-inner">
                <Link className="site-brand" to="/">
                    Marketplace
                </Link>
                <nav className="site-nav" aria-label="Primary">
                    <Link to="/#categories">Categories</Link>
                    <Link
                        to="/how-it-works"
                        aria-current={location.pathname === '/how-it-works' ? 'page' : undefined}
                    >
                        How it works
                    </Link>
                    <Link
                        to="/about"
                        aria-current={location.pathname === '/about' ? 'page' : undefined}
                    >
                        About
                    </Link>
                </nav>
                <ThemeToggle />
            </div>
        </header>
    );
}
