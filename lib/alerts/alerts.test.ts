import { describe, expect, it } from 'vitest'
import type { PulseItem } from '../../shared/types'
import { checkAlerts, dirFor, parseTarget, removeAlert, upsertAlert, type PriceAlert } from './alerts'

const item = (id: string, price: number, updatedAt: number): PulseItem => ({
  id,
  symbol: id.toUpperCase(),
  price,
  change24h: null,
  updatedAt,
  spark: [],
})
const alert = (p: Partial<PriceAlert>): PriceAlert => ({
  id: 'seeker',
  symbol: 'SKR',
  dir: 'above',
  target: 0.009,
  setAt: 1000,
  ...p,
})

describe('price alerts', () => {
  it('reads a typed target, rejects anything that is not a positive number', () => {
    expect(parseTarget('0.0085')).toBe(0.0085)
    expect(parseTarget('$0,0085')).toBe(0.0085)
    expect(parseTarget(' 150 ')).toBe(150)
    expect(parseTarget('')).toBeNull()
    expect(parseTarget('0')).toBeNull()
    expect(parseTarget('-1')).toBeNull()
    expect(parseTarget('1e3')).toBeNull()
    expect(parseTarget('abc')).toBeNull()
  })

  it('picks the direction from the current price, so a new alert never fires at once', () => {
    expect(dirFor(0.009, 0.0083)).toBe('above')
    expect(dirFor(0.007, 0.0083)).toBe('below')
  })

  it('fires when the price reaches the target and keeps the rest', () => {
    const a = [alert({}), alert({ id: 'solana', symbol: 'SOL', dir: 'below', target: 100 })]
    const r = checkAlerts(a, [item('seeker', 0.0091, 2000), item('solana', 120, 2000)])
    expect(r.hits.map((h) => [h.alert.id, h.price])).toEqual([['seeker', 0.0091]])
    expect(r.kept.map((k) => k.id)).toEqual(['solana'])
  })

  it('fires below targets at or under the target', () => {
    const r = checkAlerts([alert({ dir: 'below', target: 0.008 })], [item('seeker', 0.008, 2000)])
    expect(r.hits).toHaveLength(1)
  })

  it('ignores prices CoinGecko updated before the alert was set', () => {
    const r = checkAlerts([alert({ setAt: 5000 })], [item('seeker', 0.01, 4000)])
    expect(r.hits).toHaveLength(0)
    expect(r.kept).toHaveLength(1)
  })

  it('keeps the alert when the market is missing from the read or the price is not a number', () => {
    expect(checkAlerts([alert({})], []).kept).toHaveLength(1)
    expect(checkAlerts([alert({})], [item('seeker', NaN, 2000)]).hits).toHaveLength(0)
  })

  it('keeps one alert per market', () => {
    const one = upsertAlert([alert({})], alert({ target: 0.01 }))
    expect(one).toHaveLength(1)
    expect(one[0]!.target).toBe(0.01)
    expect(removeAlert(one, 'seeker')).toEqual([])
  })
})
