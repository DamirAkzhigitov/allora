import { test as base, expect } from '@playwright/test'
import { APP_URL, STUB_URL } from './addresses.ts'

const localHosts = [APP_URL, STUB_URL].map((url) => new URL(url).host)

type Options = {
  /** Console errors the test causes on purpose, for example a 404 response. */
  allowedConsoleErrors: RegExp[]
}

/**
 * Every test fails on a request to another host, a console error or an uncaught
 * page error. React reports hydration errors in one of the last two ways.
 */
export const test = base.extend<Options & { pageGuard: void }>({
  allowedConsoleErrors: [[], { option: true }],
  pageGuard: [
    async ({ context, allowedConsoleErrors }, use) => {
      const problems: string[] = []

      await context.route(
        (url) => !localHosts.includes(url.host),
        async (route) => {
          problems.push(`Request to another host: ${route.request().url()}`)
          await route.abort()
        }
      )
      context.on('console', (message) => {
        if (message.type() !== 'error') return
        const text = `${message.text()} (${message.location().url})`
        if (allowedConsoleErrors.some((allowed) => allowed.test(text))) return
        problems.push(`Console error: ${text}`)
      })
      context.on('weberror', (webError) => {
        problems.push(`Page error: ${webError.error().message}`)
      })

      await use()

      expect(problems, 'problems seen while the test ran').toEqual([])
    },
    { auto: true }
  ]
})

export { expect }
