export type Theme = 'light' | 'dark';

const storageKey = 'theme';

export function currentTheme(): Theme {
    const theme = document.documentElement.dataset.theme;
    if (theme === 'light' || theme === 'dark') return theme;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(theme: Theme) {
    document.documentElement.dataset.theme = theme;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
        themeColor.setAttribute('content', theme === 'dark' ? '#16171d' : '#ffffff');
    }
    try {
        localStorage.setItem(storageKey, theme);
    } catch {
        // Ignore quota or private-mode failures; the page theme still updates.
    }
}

export function toggleTheme() {
    applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
}
