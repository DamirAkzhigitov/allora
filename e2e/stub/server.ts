import { Miniflare, Response } from 'miniflare'
import { STUB_URL } from '../addresses.ts'
import { catalogResponse } from './catalog.ts'

const { hostname, port } = new URL(STUB_URL)

/*
 * The stub is a local Worker with the name the app's CATALOG binding points to,
 * so the storefront finds it through CLOUDFLARE_DEV_REGISTRY_PATH. The browser
 * gets only product images from STUB_URL. The Worker only passes requests on to
 * catalogResponse, which runs here in Node.
 *
 * Keep the miniflare version equal to the one @cloudflare/vite-plugin uses:
 * both sides have to agree on the registry format.
 */
const stub = new Miniflare({
  host: hostname,
  port: Number(port),
  cf: false,
  logRequests: false,
  workers: [
    {
      config: {
        name: 'allora-backend-dev',
        compatibilityDate: '2026-12-10',
        manifest: {
          mainModule: 'index.js',
          modules: {
            'index.js': {
              type: 'esm',
              contents:
                'export default { fetch: (request, env) => env.STUB.fetch(request) }'
            }
          }
        },
        env: {
          STUB: {
            type: 'fetcher',
            handler: async (request: {
              method: string
              url: string
              text(): Promise<string>
            }) => {
              const { status, contentType, body } = catalogResponse(
                request.method,
                new URL(request.url),
                await request.text()
              )
              return new Response(status === 204 ? null : body, {
                status,
                headers: { 'content-type': contentType }
              })
            }
          }
        }
      }
    }
  ]
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void stub.dispose().finally(() => process.exit(0))
  })
}

await stub.ready
console.log(`Stub catalog on ${STUB_URL}`)
