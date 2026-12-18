import './page.css';
import { Link } from 'react-router';

export function NotFoundView() {
    return (
        <main className="page">
            <p className="page-missing">Page not found.</p>
            <p>
                <Link className="page-back" to="/">
                    All categories
                </Link>
            </p>
        </main>
    );
}
