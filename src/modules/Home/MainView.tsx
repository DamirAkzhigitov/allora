import './MainView.css';
import { categories } from './categories.ts';

export function MainView() {
    const lcpCategoryId = categories.find((category) => category.image)?.id;

    return (
        <main className="home">
            <header className="home-header">
                <h1>Allora</h1>
                <p>Browse by category</p>
            </header>
            <ul className="home-gallery">
                {categories.map((category) => (
                    <li
                        key={category.id}
                        className={[
                            'home-tile',
                            category.large && 'home-tile--large',
                            category.image && 'home-tile--image'
                        ]
                            .filter(Boolean)
                            .join(' ')}
                    >
                        {category.image ? (
                            <img
                                className="home-tile-image"
                                src={category.image}
                                alt=""
                                fetchPriority={category.id === lcpCategoryId ? 'high' : 'auto'}
                            />
                        ) : null}
                        <h2>{category.title}</h2>
                        <p>{category.detail}</p>
                    </li>
                ))}
            </ul>
        </main>
    );
}
