import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
    worker: {
        name: 'allora',
        entrypoint: './worker/index.ts',
        compatibilityDate: '2026-12-18',
        assets: {
            htmlHandling: 'none',
            runWorkerFirst: ['/*', '!/assets/*', '!/favicon.svg']
        },
        env: {
            ASSETS: bindings.assets()
        }
    }
});
