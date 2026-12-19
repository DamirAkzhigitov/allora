import { setCatalogFetch } from '../src/api/catalog.ts';
import { applyDocumentMeta, render } from '../src/entry-server';

type Assets = {
    fetch(input: Request | URL): Promise<Response>;
};

type Catalog = {
    fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
};

function stateScript(state: unknown) {
    const json = JSON.stringify(state).replace(/</g, '\\u003c');
    return `<script>window.__PRELOADED_STATE__ = ${json}</script>`;
}

export default {
    async fetch(request: Request, env: { ASSETS: Assets; CATALOG: Catalog }) {
        setCatalogFetch((input, init) => env.CATALOG.fetch(input, init));
        const url = new URL(request.url);
        const templateResponse = await env.ASSETS.fetch(new URL('/index.html', url));
        if (!templateResponse.ok) {
            return new Response('Not found', { status: templateResponse.status });
        }

        const template = await templateResponse.text();
        const rendered = await render(url.pathname + url.search);
        const page = applyDocumentMeta(template, rendered.title, rendered.description)
            .replace('<!--app-css-->', '')
            .replace('<!--app-html-->', () => rendered.html)
            .replace('<!--app-state-->', () => stateScript(rendered.state));

        return new Response(page, {
            headers: { 'content-type': 'text/html;charset=UTF-8' }
        });
    }
};
