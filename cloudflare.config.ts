import { bindings, defineConfig } from 'cf/config';

export default defineConfig(({ mode }) => {
    if (mode === 'development') {
        return {
            worker: {
                name: 'allora-dev',
                entrypoint: './worker/index.ts',
                compatibilityDate: '2026-12-18',
                domains: ['dev.agoralane.com'],
                assets: {
                    htmlHandling: 'none',
                    runWorkerFirst: [
                        '/*',
                        '!/assets/*',
                        // Files served by the Vite dev server
                        '!/@*',
                        '!/src/*',
                        '!/node_modules/*',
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
                    CATALOG: bindings.worker({ worker: 'allora-backend-dev' })
                }
            }
        };
    }

    return {
        worker: {
            name: 'allora',
            entrypoint: './holding/worker.ts',
            compatibilityDate: '2026-12-18',
            domains: ['agoralane.com'],
            workersDev: false,
            assets: {
                htmlHandling: 'none',
                runWorkerFirst: true
            }
        }
    };
});
