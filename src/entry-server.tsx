import './index.css';
import { renderToString } from 'react-dom/server';
import { Provider } from 'react-redux';
import { StaticRouter } from 'react-router';
import App from './App';
import { categoryItemsArg } from './api/catalog.ts';
import { catalogApi } from './api/catalogApi.ts';
import { categories } from './modules/Home/categories.ts';
import { applyDocumentMeta, pageMeta } from './pageMeta.ts';
import { makeStore } from './store';

function catalogRoute(url: string) {
    const queryIndex = url.indexOf('?');
    const path = queryIndex === -1 ? url : url.slice(0, queryIndex);
    const search = new URLSearchParams(queryIndex === -1 ? '' : url.slice(queryIndex + 1));
    const itemMatch = path.match(/^\/categories\/([^/]+)\/items\/([^/]+)\/?$/);
    if (itemMatch) {
        return {
            categoryId: decodeURIComponent(itemMatch[1]),
            itemId: decodeURIComponent(itemMatch[2]),
            search
        };
    }
    const categoryMatch = path.match(/^\/categories\/([^/]+)\/?$/);
    if (categoryMatch) {
        return { categoryId: decodeURIComponent(categoryMatch[1]), search };
    }
    return null;
}

export { applyDocumentMeta };

export async function render(url: string) {
    const store = makeStore();
    const route = catalogRoute(url);
    const category = route ? categories.find((entry) => entry.id === route.categoryId) : undefined;

    if (category && route?.itemId) {
        store.dispatch(
            catalogApi.endpoints.getItem.initiate({
                categoryId: category.id,
                itemId: route.itemId
            })
        );
    } else if (category) {
        store.dispatch(catalogApi.endpoints.getCategoryFilters.initiate(category.id));
        store.dispatch(
            catalogApi.endpoints.getCategoryItems.initiate(
                categoryItemsArg(category.id, route?.search ?? new URLSearchParams())
            )
        );
    }

    await Promise.all(store.dispatch(catalogApi.util.getRunningQueriesThunk()));

    const html = renderToString(
        <Provider store={store}>
            <StaticRouter location={url}>
                <App />
            </StaticRouter>
        </Provider>
    );

    const state = store.getState();
    const itemTitle =
        category && route?.itemId
            ? catalogApi.endpoints.getItem.select({
                  categoryId: category.id,
                  itemId: route.itemId
              })(state).data?.title
            : undefined;
    const meta = pageMeta(url, itemTitle);

    return { html, state, title: meta.title, description: meta.description };
}
