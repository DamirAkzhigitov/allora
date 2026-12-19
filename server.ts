import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
    createServer as createViteServer,
    type EnvironmentModuleNode,
    type ViteDevServer
} from 'vite';

const isProd = process.env.NODE_ENV === 'production';
const root = import.meta.dirname;
const clientDist = path.resolve(root, 'dist/client');

type RenderResult = { html: string; state: unknown; title: string; description: string };

type RenderModule = {
    render: (url: string) => RenderResult | Promise<RenderResult>;
    applyDocumentMeta: (template: string, title: string, description: string) => string;
};

function stateScript(state: unknown) {
    const json = JSON.stringify(state).replace(/</g, '\\u003c');
    return `<script>window.__PRELOADED_STATE__ = ${json}</script>`;
}

function cssUrls(mod: EnvironmentModuleNode, seen = new Set<string>()): string[] {
    if (seen.has(mod.url)) return [];
    seen.add(mod.url);

    const urls: string[] = [];
    const clean = mod.url.split('?')[0];
    if (clean.startsWith('/src/') && clean.endsWith('.css')) urls.push(clean);
    for (const child of mod.importedModules) urls.push(...cssUrls(child, seen));
    return urls;
}

async function devCss(vite: ViteDevServer) {
    const entry = await vite.environments.ssr.moduleGraph.getModuleByUrl('/src/entry-server.tsx');
    if (!entry) return '';

    const tags = await Promise.all(
        cssUrls(entry).map(async (url) => {
            const result = await vite.transformRequest(`${url}?direct`);
            const css = result?.code?.trim();
            if (!css) return '';
            return `<style data-vite-dev-css>${css.replace(/<\/style/gi, '<\\/style')}</style>`;
        })
    );
    return tags.join('');
}

async function start() {
    const app = express();
    let vite: ViteDevServer | undefined;

    if (isProd) {
        app.use(express.static(clientDist, { index: false }));
    } else {
        vite = await createViteServer({
            configFile: path.resolve(root, 'vite.node.config.ts'),
            server: { middlewareMode: true },
            appType: 'custom'
        });
        app.use(vite.middlewares);
    }

    app.use('*all', async (req: Request, res: Response, next: NextFunction) => {
        try {
            let template: string;
            let render: RenderModule['render'];
            let applyDocumentMeta: RenderModule['applyDocumentMeta'];

            if (isProd) {
                template = fs.readFileSync(path.resolve(clientDist, 'index.html'), 'utf-8');
                ({ render, applyDocumentMeta } = await import('./dist/server/entry-server.js'));
            } else {
                template = fs.readFileSync(path.resolve(root, 'index.html'), 'utf-8');
                template = await vite!.transformIndexHtml(req.originalUrl, template);
                ({ render, applyDocumentMeta } =
                    await vite!.ssrLoadModule('/src/entry-server.tsx'));
            }

            const rendered = await render(req.originalUrl);
            const css = !isProd && vite ? await devCss(vite) : '';
            const page = applyDocumentMeta(template, rendered.title, rendered.description)
                .replace('<!--app-css-->', () => css)
                .replace('<!--app-html-->', () => rendered.html)
                .replace('<!--app-state-->', () => stateScript(rendered.state));

            res.status(200).set({ 'Content-Type': 'text/html' }).end(page);
        } catch (error) {
            if (!isProd && error instanceof Error) vite?.ssrFixStacktrace(error);
            next(error);
        }
    });

    app.listen(5173, () => {
        console.log('http://localhost:5173');
    });
}

start();
