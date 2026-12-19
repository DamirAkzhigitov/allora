import { toggleTheme } from './theme.ts';

export function ThemeToggle() {
    return (
        <button type="button" className="theme-toggle" onClick={toggleTheme}>
            <span className="theme-toggle-dark">Dark theme</span>
            <span className="theme-toggle-light">Light theme</span>
        </button>
    );
}
