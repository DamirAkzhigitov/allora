type RequestError = { status?: unknown; originalStatus?: unknown }

/** What to show when a request failed. Too many requests is worth its own message. */
export function loadErrorMessage(error: unknown, fallback: string) {
  const { status, originalStatus } = (error ?? {}) as RequestError
  // A firewall rule at Cloudflare answers with HTML instead of JSON. The status
  // is then PARSING_ERROR, and the real one is in originalStatus.
  return status === 429 || originalStatus === 429
    ? 'Too many requests. Please wait a minute and try again.'
    : fallback
}
