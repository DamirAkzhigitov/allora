import { bindings, defineConfig } from 'cf/config'

export default defineConfig(({ mode }) => {
  if (mode === 'development') {
    return {
      worker: {
        name: 'allora-dev',
        entrypoint: './worker/index.ts',
        compatibilityDate: '2026-12-18',
        domains: ['dev.agoralane.com'],
        // Bot protection and firewall rules do not cover workers.dev addresses
        workersDev: false,
        previewUrls: false,
        observability: {
          enabled: true,
          // One line per request would keep visitors' addresses
          logs: { invocationLogs: false }
        },
        assets: {
          htmlHandling: 'none',
          runWorkerFirst: [
            '/*',
            '!/assets/*',
            // Files served by the Vite dev server
            '!/@*',
            '!/src/*',
            '!/node_modules/*',
            '!/demo-stores/*',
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
          CATALOG: bindings.worker({ worker: 'allora-backend-dev' }),
          // Requests to /api per visitor and minute, see worker/api.ts. Several
          // visitors can share one address, so keep room for more than one.
          API_LIMIT: bindings.rateLimit({
            namespace: '3301',
            simple: { limit: 120, period: 60 }
          }),
          CHECK_LIMIT: bindings.rateLimit({
            namespace: '3302',
            simple: { limit: 10, period: 60 }
          }),
          // The same count of the same visitor, see worker/counts.ts
          REPEAT_LIMIT: bindings.rateLimit({
            namespace: '3303',
            simple: { limit: 1, period: 60 }
          })
        }
      }
    }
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
  }
})
