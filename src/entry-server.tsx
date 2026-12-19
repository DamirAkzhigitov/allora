import './index.css';
import { renderToString } from 'react-dom/server';
import { Provider } from 'react-redux';
import { StaticRouter } from 'react-router';
import App from './App';
import { categories } from './modules/Home/categories.ts';
import { applyDocumentMeta, pageMeta } from './pageMeta.ts';
import { loadCategoryItems, loadItem, makeStore } from './store';

function catalogRoute(url: string) {
    const path = url.split('?')[0];
    const itemMatch = path.match(/^\/categories\/([^/]+)\/items\/([^/]+)\/?$/);
    if (itemMatch) {
        return {
            categoryId: decodeURIComponent(itemMatch[1]),
            itemId: decodeURIComponent(itemMatch[2])
        };
    }
    const categoryMatch = path.match(/^\/categories\/([^/]+)\/?$/);
    if (categoryMatch) {
        return { categoryId: decodeURIComponent(categoryMatch[1]) };
    }
    return null;
}

export { applyDocumentMeta };

export async function render(url: string) {
    const store = makeStore();
    const route = catalogRoute(url);
    const category = route ? categories.find((entry) => entry.id === route.categoryId) : undefined;

    if (category && route?.itemId) {
        await store.dispatch(loadItem({ categoryId: category.id, itemId: route.itemId }));
    } else if (category) {
        await store.dispatch(loadCategoryItems(category.id));
    }

    const html = renderToString(
        <Provider store={store}>
            <StaticRouter location={url}>
                <App />
            </StaticRouter>
        </Provider>
    );

    const state = store.getState();
    const meta = pageMeta(url, state.catalog.item?.title);

    return { html, state, title: meta.title, description: meta.description };
}
