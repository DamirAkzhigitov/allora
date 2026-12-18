import './page.css';
import { Link, useParams } from 'react-router';
import { categories } from './categories.ts';
import { itemsForCategory } from './items.ts';

export function CategoryView() {
    const { categoryId = '' } = useParams();
    const category = categories.find((entry) => entry.id === categoryId);

    if (!category) {
        return (
            <main className="page">
                <p className="page-missing">Category not found.</p>
                <p>
                    <Link className="page-back" to="/">
                        All categories
                    </Link>
                </p>
            </main>
        );
    }

    const categoryItems = itemsForCategory(category.id);

    return (
        <main className="page">
            <Link className="page-back" to="/">
                All categories
            </Link>
            <header className="page-header">
                <h1>{category.title}</h1>
                <p>{category.detail}</p>
            </header>
            <ul className="page-list">
                {categoryItems.map((item) => (
                    <li key={item.id}>
                        <Link to={`/categories/${category.id}/items/${item.id}`}>
                            <h2>{item.title}</h2>
                            <p>{item.detail}</p>
                        </Link>
                    </li>
                ))}
            </ul>
        </main>
    );
}
