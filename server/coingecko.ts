import type { Candle, PulseItem } from '../shared/types'

/**
 * CoinGecko API, server side only. The key never reaches the app.
 *
 * Each key type pairs a base URL with its own header; CoinGecko refuses a mismatch (error 10010 / 10011),
 * which looks like an empty quota from outside. So the pairing lives here and nowhere else:
 *
 *   keyless  https://api.coingecko.com/api/v3      no header (public, low rate limit)
 *   demo     https://api.coingecko.com/api/v3      x-cg-demo-api-key
 *   pro      https://pro-api.coingecko.com/api/v3  x-cg-pro-api-key   (Analyst and above)
 */
export type CgEnv = { COINGECKO_API_KEY?: string; COINGECKO_KEY_TYPE?: string }

export class CgError extends Error {
  constructor(
    readonly kind: 'not_configured' | 'rate_limited' | 'upstream' | 'bad_data',
    message: string,
  ) {
    super(message)
    this.name = 'CgError'
  }
}

export function cgEndpoint(env: CgEnv): { base: string; headers: Record<string, string> } {
  const key = env.COINGECKO_API_KEY?.trim()
  // A key with whitespace inside (e.g. pasted twice, one per line) is invalid as a header value.
  // Refuse it here with a message that never contains the key.
  if (key && /\s/.test(key))
    throw new CgError('not_configured', 'COINGECKO_API_KEY contains whitespace or line breaks; store exactly one key')
  const accept = { accept: 'application/json' }
  if (!key) return { base: 'https://api.coingecko.com/api/v3', headers: accept }
  if (env.COINGECKO_KEY_TYPE === 'pro')
    return { base: 'https://pro-api.coingecko.com/api/v3', headers: { ...accept, 'x-cg-pro-api-key': key } }
  if (env.COINGECKO_KEY_TYPE === 'demo')
    return { base: 'https://api.coingecko.com/api/v3', headers: { ...accept, 'x-cg-demo-api-key': key } }
  // Demo and pro keys look alike; a guess fails every call. An untyped key is a configuration error.
  throw new CgError('not_configured', 'COINGECKO_API_KEY is set without COINGECKO_KEY_TYPE (pro or demo)')
}

const TIMEOUT_MS = 6_000

export async function cgGet(env: CgEnv, path: string, fetchImpl: typeof fetch = fetch): Promise<unknown> {
  const { base, headers } = cgEndpoint(env)
  let res: Response
  try {
    res = await fetchImpl(`${base}${path}`, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) })
  } catch (e) {
    // The runtime's message can quote request headers, i.e. the key. Log the kind only, never the message.
    console.error('coingecko fetch failed:', (e as Error).name)
    throw new CgError('upstream', 'CoinGecko not reachable')
  }
  if (res.status === 429) throw new CgError('rate_limited', 'CoinGecko rate limit reached')
  if (!res.ok) throw new CgError('upstream', `CoinGecko answered ${res.status}`)
  return res.json()
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/**
 * `/coins/{id}/ohlc` answers `[[ms, open, high, low, close], ...]`.
 * A row with a missing or non-numeric field is left out, never filled in.
 */
export function parseOhlc(raw: unknown): Candle[] {
  if (!Array.isArray(raw)) throw new CgError('bad_data', 'OHLC answer is not a list')
  const out: Candle[] = []
  for (const row of raw) {
    if (!Array.isArray(row) || row.length < 5 || !row.slice(0, 5).every(isNum)) continue
    const [t, o, h, l, c] = row as number[]
    if (h < l || o <= 0 || c <= 0) continue
    out.push({ t, o, h, l, c })
  }
  out.sort((a, b) => a.t - b.t)
  // CoinGecko can repeat the last (still open) candle; keep the newest copy of each open time.
  const dedup: Candle[] = []
  for (const k of out) {
    if (dedup.length && dedup[dedup.length - 1].t === k.t) dedup[dedup.length - 1] = k
    else dedup.push(k)
  }
  if (raw.length > 0 && dedup.length === 0) throw new CgError('bad_data', 'No readable OHLC row')
  return dedup
}

/** Median step between candles, in minutes (CoinGecko picks the interval from `days`). */
export function intervalMinutes(candles: Candle[]): number {
  if (candles.length < 2) return 0
  const steps = candles
    .slice(1)
    .map((k, i) => k.t - candles[i].t)
    .sort((a, b) => a - b)
  return Math.round(steps[Math.floor(steps.length / 2)] / 60_000)
}

/**
 * `/coins/markets?vs_currency=usd&ids=...&sparkline=true&price_change_percentage=24h`.
 * Items without a price are left out: a dash in the app beats a made-up number.
 */
export function parseMarkets(raw: unknown, symbols: Record<string, string>): PulseItem[] {
  if (!Array.isArray(raw)) throw new CgError('bad_data', 'Markets answer is not a list')
  const items: PulseItem[] = []
  for (const r of raw as Record<string, unknown>[]) {
    const id = typeof r?.id === 'string' ? r.id : null
    if (!id || !(id in symbols) || !isNum(r.current_price)) continue
    const updated = typeof r.last_updated === 'string' ? Date.parse(r.last_updated) : NaN
    if (!Number.isFinite(updated)) continue
    const sparkRaw = (r.sparkline_in_7d as { price?: unknown } | undefined)?.price
    const spark = Array.isArray(sparkRaw) ? sparkRaw.filter(isNum) : []
    items.push({
      id,
      symbol: symbols[id],
      price: r.current_price,
      change24h: isNum(r.price_change_percentage_24h) ? r.price_change_percentage_24h : null,
      updatedAt: updated,
      spark,
    })
  }
  return items
}
