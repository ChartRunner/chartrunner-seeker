import { CgError } from './coingecko'

export function json(body: unknown, status = 200, cacheSeconds = 0): Response {
  const headers: Record<string, string> = { 'content-type': 'application/json; charset=utf-8' }
  headers['cache-control'] =
    cacheSeconds > 0 ? `public, s-maxage=${cacheSeconds}, stale-while-revalidate=30` : 'no-store'
  return new Response(JSON.stringify(body), { status, headers })
}

export function errorResponse(e: unknown): Response {
  if (e instanceof CgError) {
    const status = e.kind === 'rate_limited' ? 503 : e.kind === 'not_configured' ? 500 : 502
    return json({ error: e.kind, message: e.message }, status)
  }
  return json({ error: 'internal', message: 'Unexpected server error' }, 500)
}

export function serverEnv(): Record<string, string | undefined> {
  return (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}
}
