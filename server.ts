import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer, type ViteDevServer } from 'vite';

const isProd = process.env.NODE_ENV === 'production';
const root = import.meta.dirname;
const clientDist = path.resolve(root, 'dist/client');

type RenderResult = { html: string; state: unknown };

function stateScript(state: unknown) {
    const json = JSON.stringify(state).replace(/</g, '\\u003c');
    return `<script>window.__PRELOADED_STATE__ = ${json}</script>`;
}

async function start() {
    const app = express();
    let vite: ViteDevServer | undefined;

    if (isProd) {
        app.use(express.static(clientDist, { index: false }));
    } else {
        vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'custom'
        });
        app.use(vite.middlewares);
    }

    app.use('*all', async (req: Request, res: Response, next: NextFunction) => {
        try {
            let template: string;
            let render: () => RenderResult | Promise<RenderResult>;

            if (isProd) {
                template = fs.readFileSync(path.resolve(clientDist, 'index.html'), 'utf-8');
                ({ render } = await import('./dist/server/entry-server.js'));
            } else {
                template = fs.readFileSync(path.resolve(root, 'index.html'), 'utf-8');
                template = await vite!.transformIndexHtml(req.originalUrl, template);
                ({ render } = await vite!.ssrLoadModule('/src/entry-server.tsx'));
            }

            const rendered = await render();
            const page = template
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
