import { describe, expect, it } from 'vitest'
import { CgError, cgEndpoint, intervalMinutes, parseMarkets, parseOhlc } from './coingecko'

describe('cgEndpoint', () => {
  it('pairs each key type with its host and header', () => {
    expect(cgEndpoint({}).base).toBe('https://api.coingecko.com/api/v3')
    expect(cgEndpoint({ COINGECKO_API_KEY: 'k', COINGECKO_KEY_TYPE: 'pro' }).headers['x-cg-pro-api-key']).toBe('k')
    expect(cgEndpoint({ COINGECKO_API_KEY: 'k', COINGECKO_KEY_TYPE: 'demo' }).headers['x-cg-demo-api-key']).toBe('k')
  })
  it('refuses an untyped key', () => {
    expect(() => cgEndpoint({ COINGECKO_API_KEY: 'k' })).toThrow(CgError)
  })
  it('refuses a key with line breaks without echoing it', () => {
    let msg = ''
    try {
      cgEndpoint({ COINGECKO_API_KEY: 'SECRETk\nSECRETk', COINGECKO_KEY_TYPE: 'pro' })
    } catch (e) {
      msg = (e as Error).message
    }
    expect(msg).toMatch(/whitespace/)
    expect(msg).not.toContain('SECRET')
  })
  it('trims surrounding whitespace', () => {
    expect(cgEndpoint({ COINGECKO_API_KEY: ' k\n', COINGECKO_KEY_TYPE: 'pro' }).headers['x-cg-pro-api-key']).toBe('k')
  })
})

describe('parseOhlc', () => {
  it('sorts, drops unreadable rows and keeps the newest copy of a repeated candle', () => {
    const raw = [
      [3_600_000, 2, 3, 1, 2.5],
      [1_800_000, 1, 2, 0.5, 2],
      [1_800_000, 1, 2.2, 0.5, 2.1],
      [5_400_000, 'x', 1, 1, 1],
      [7_200_000, 2, 1, 3, 2],
    ]
    const k = parseOhlc(raw)
    expect(k.map((c) => c.t)).toEqual([1_800_000, 3_600_000])
    expect(k[0].c).toBe(2.1)
    expect(intervalMinutes(k)).toBe(30)
  })
  it('treats a list with no readable row as an error, an empty list as empty', () => {
    expect(() => parseOhlc([['a']])).toThrow(CgError)
    expect(parseOhlc([])).toEqual([])
  })
})

describe('parseMarkets', () => {
  it('keeps only offered ids with a price and a timestamp', () => {
    const items = parseMarkets(
      [
        {
          id: 'solana',
          current_price: 140.5,
          price_change_percentage_24h: -1.2,
          last_updated: '2026-12-09T10:00:00Z',
          sparkline_in_7d: { price: [1, 2, null, 3] },
        },
        { id: 'seeker', current_price: null, last_updated: '2026-12-09T10:00:00Z' },
        { id: 'other', current_price: 1, last_updated: '2026-12-09T10:00:00Z' },
      ],
      { solana: 'SOL', seeker: 'SKR' },
    )
    expect(items).toEqual([
      {
        id: 'solana',
        symbol: 'SOL',
        price: 140.5,
        change24h: -1.2,
        updatedAt: Date.parse('2026-12-09T10:00:00Z'),
        spark: [1, 2, 3],
      },
    ])
  })
})
