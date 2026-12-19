import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router';
import { categories } from '../Home/categories.ts';
import { loadCategoryItems, type AppDispatch, type RootState } from '../../store.ts';

export function CategoryView() {
    const { categoryId = '' } = useParams();
    const category = categories.find((entry) => entry.id === categoryId);
    const dispatch = useDispatch<AppDispatch>();
    const catalog = useSelector((state: RootState) => state.catalog);
    const matches = category !== undefined && catalog.categoryId === category.id;

    useEffect(() => {
        if (!category) return;
        if (matches && catalog.itemsStatus !== 'idle') return;
        void dispatch(loadCategoryItems(category.id));
    }, [category, matches, catalog.itemsStatus, dispatch]);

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

    const items = matches && catalog.itemsStatus === 'ready' ? catalog.items : [];

    return (
        <main className="page">
            <Link className="page-back" to="/">
                All categories
            </Link>
            <header className="page-header">
                <h1>{category.title}</h1>
                <p>{category.detail}</p>
            </header>
            <p className="page-note">Prices are indicative and may change.</p>
            {matches && catalog.itemsStatus === 'error' ? (
                <p className="page-missing">Items could not be loaded.</p>
            ) : null}
            {matches && catalog.itemsStatus === 'loading' ? <p>Loading items…</p> : null}
            {matches && catalog.itemsStatus === 'ready' && items.length === 0 ? (
                <p>No items yet.</p>
            ) : null}
            <ul className="page-list">
                {items.map((item) => (
                    <li key={item.id}>
                        <Link to={`/categories/${category.id}/items/${item.id}`}>
                            <h2>{item.title}</h2>
                            {item.detail ? <p>{item.detail}</p> : null}
                            {item.fromPrice ? (
                                <p>
                                    From {item.fromPrice} {item.fromCurrency}
                                    {item.available ? '' : ' · Unavailable'}
                                </p>
                            ) : null}
                        </Link>
                    </li>
                ))}
            </ul>
        </main>
    );
}
