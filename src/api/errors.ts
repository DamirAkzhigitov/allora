/** What to show when a request failed. Too many requests is worth its own message. */
export function loadErrorMessage(error: unknown, fallback: string) {
  const tooMany =
    error &&
    typeof error === 'object' &&
    'status' in error &&
    error.status === 429
  return tooMany
    ? 'Too many requests. Please wait a minute and try again.'
    : fallback
}
