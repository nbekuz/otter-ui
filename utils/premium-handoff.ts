import { setAuthTokens } from '~/utils/auth-session'

export function readQueryToken(value: unknown): string {
  const raw = Array.isArray(value) ? value[0] : value
  return String(raw || '').trim()
}

export function handoffTokensFromQuery(query: Record<string, unknown> | null | undefined) {
  if (!query) return null
  const access = readQueryToken(query.access_token)
  if (!access) return null
  const refresh = readQueryToken(query.refresh_token)
  return {
    access,
    refresh: refresh || access,
  }
}

/** Store app JWT from the payment URL so the browser session matches the phone. */
export function applyPremiumHandoffTokens(query: Record<string, unknown> | null | undefined): boolean {
  if (!import.meta.client) return false
  const tokens = handoffTokensFromQuery(query)
  if (!tokens) return false
  setAuthTokens(tokens)
  return true
}

export function stripHandoffTokens<T extends Record<string, unknown>>(query: T): T {
  const next = { ...query }
  delete next.access_token
  delete next.refresh_token
  return next
}
