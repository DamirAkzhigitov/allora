import type { ApiEnv } from '../../worker/api.ts'

const limit = () => Promise.reject(new Error('Pages must not be limited here'))

/** For tests that only open pages. Search engines read those, so nothing in the Worker counts them. */
export const noLimits: Pick<ApiEnv, 'API_LIMIT' | 'CHECK_LIMIT'> = {
  API_LIMIT: { limit },
  CHECK_LIMIT: { limit }
}
