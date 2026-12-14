import type { PulseItem } from '../../shared/types'

/**
 * Price alert: one per market, kept on this phone only (no server, no push token). It fires once, when a price
 * the app or the widget read from CoinGecko is at or past the target, and is then removed.
 */
export interface PriceAlert {
  /** CoinGecko coin id (shared/markets.ts). */
  id: string
  symbol: string
  dir: 'above' | 'below'
  /** Target in USD. */
  target: number
  /** When the alert was set (ms). */
  setAt: number
}

export interface AlertHit {
  alert: PriceAlert
  /** The price that crossed the target, as CoinGecko sent it. */
  price: number
  /** CoinGecko's own update time of that price (ms). */
  updatedAt: number
}

/** A target the user typed: a positive, finite number, or null. Accepts "0.0083", "$0.0083" and "0,0083". */
export function parseTarget(raw: string): number | null {
  const s = raw.trim().replace(/^\$/, '').replace(',', '.')
  if (!/^\d*\.?\d+$/.test(s)) return null
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? n : null
}

/** The direction that makes sense for a target: above the current price is a rise, below is a fall. */
export function dirFor(target: number, current: number): PriceAlert['dir'] {
  return target >= current ? 'above' : 'below'
}

/** A new alert, stamped now: only prices CoinGecko updates after this moment can fire it. */
export function newAlert(
  id: string,
  symbol: string,
  dir: PriceAlert['dir'],
  target: number,
  now = Date.now(),
): PriceAlert {
  return { id, symbol, dir, target, setAt: now }
}

/** Sets or replaces the alert of one market. */
export function upsertAlert(alerts: readonly PriceAlert[], next: PriceAlert): PriceAlert[] {
  return [...alerts.filter((a) => a.id !== next.id), next]
}

export function removeAlert(alerts: readonly PriceAlert[], id: string): PriceAlert[] {
  return alerts.filter((a) => a.id !== id)
}

/**
 * Splits the alerts into the ones a price reached and the ones still waiting. Only prices CoinGecko updated after
 * the alert was set count, so a stored pulse from before can never fire a new alert. A market missing from the
 * read keeps its alert: no price is not a crossing.
 */
export function checkAlerts(
  alerts: readonly PriceAlert[],
  items: readonly PulseItem[],
): { hits: AlertHit[]; kept: PriceAlert[] } {
  const byId = new Map(items.map((i) => [i.id, i]))
  const hits: AlertHit[] = []
  const kept: PriceAlert[] = []
  for (const a of alerts) {
    const p = byId.get(a.id)
    const fresh = p && Number.isFinite(p.price) && p.updatedAt > a.setAt
    const crossed = fresh && (a.dir === 'above' ? p.price >= a.target : p.price <= a.target)
    if (crossed) hits.push({ alert: a, price: p.price, updatedAt: p.updatedAt })
    else kept.push(a)
  }
  return { hits, kept }
}
