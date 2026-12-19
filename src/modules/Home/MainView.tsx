import './MainView.css';
import { Link } from 'react-router';
import { ThemeToggle } from '../../ThemeToggle.tsx';
import { categories } from './categories.ts';

export function MainView() {
    const lcpCategoryId = categories.find((category) => category.image)?.id;

    return (
        <main className="home">
            <header className="home-header">
                <div>
                    <h1>Marketplace | Discover Local Deals, Products & Services</h1>
                    <p>Browse by category</p>
                </div>
                <ThemeToggle />
            </header>
            <ul className="home-gallery">
                {categories.map((category) => (
                    <li
                        key={category.id}
                        className={
                            category.large
                                ? 'home-tile-cell home-tile-cell--large'
                                : 'home-tile-cell'
                        }
                    >
                        <Link
                            className={['home-tile', category.image && 'home-tile--image']
                                .filter(Boolean)
                                .join(' ')}
                            to={`/categories/${category.id}`}
                        >
                            {category.image ? (
                                <img
                                    className="home-tile-image"
                                    src={category.image}
                                    alt=""
                                    fetchPriority={category.id === lcpCategoryId ? 'high' : 'auto'}
                                />
                            ) : null}
                            {category.imageDark ? (
                                <img
                                    className="home-tile-image home-tile-image--dark"
                                    src={category.imageDark}
                                    alt=""
                                />
                            ) : null}
                            <h2>{category.title}</h2>
                            <p>{category.detail}</p>
                        </Link>
                    </li>
                ))}
            </ul>
        </main>
    );
}
