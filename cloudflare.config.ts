import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
    worker: {
        name: 'allora',
        entrypoint: './worker/index.ts',
        compatibilityDate: '2026-12-18',
        assets: {
            htmlHandling: 'none',
            runWorkerFirst: [
                '/*',
                '!/assets/*',
                '!/favicon.ico',
                '!/favicon-16x16.png',
                '!/favicon-32x32.png',
                '!/apple-touch-icon.png',
                '!/android-chrome-192x192.png',
                '!/android-chrome-512x512.png',
                '!/site.webmanifest'
            ]
        },
        env: {
            ASSETS: bindings.assets(),
            CATALOG: bindings.worker({ worker: 'allora-backend' })
        }
    }
});
