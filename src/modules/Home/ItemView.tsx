import './page.css';
import { Link, useParams } from 'react-router';
import { categories } from './categories.ts';
import { findItem } from './items.ts';

export function ItemView() {
    const { categoryId = '', itemId = '' } = useParams();
    const category = categories.find((entry) => entry.id === categoryId);
    const item = category ? findItem(category.id, itemId) : undefined;

    if (!category || !item) {
        return (
            <main className="page">
                <p className="page-missing">Item not found.</p>
                <p>
                    <Link className="page-back" to={category ? `/categories/${category.id}` : '/'}>
                        {category ? category.title : 'All categories'}
                    </Link>
                </p>
            </main>
        );
    }

    return (
        <main className="page">
            <Link className="page-back" to={`/categories/${category.id}`}>
                {category.title}
            </Link>
            <header className="page-header">
                <h1>{item.title}</h1>
                <p>{item.detail}</p>
            </header>
        </main>
    );
}
