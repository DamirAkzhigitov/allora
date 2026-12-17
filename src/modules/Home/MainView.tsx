import './MainView.css';
import { categories } from './categories.ts';

export function MainView() {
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
                        className={category.large ? 'home-tile home-tile--large' : 'home-tile'}
                    >
                        <h2>{category.title}</h2>
                        <p>{category.detail}</p>
                    </li>
                ))}
            </ul>
        </main>
    );
}
