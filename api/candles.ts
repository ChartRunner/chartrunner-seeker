import { marketById } from '../shared/markets'
import type { CandlesResponse } from '../shared/types'
import { cgGet, intervalMinutes, parseOhlc } from '../server/coingecko'
import { errorResponse, json, serverEnv } from '../server/http'

/**
 * GET /api/candles?id=solana : the last day of 30-minute candles (48) from `/coins/{id}/ohlc`
 * CoinGecko returns 30-minute candles for days=1 and 2, but the keyless and demo API only accept
 * days in 1/7/14/30/90/180/365 (days=2 answered 400 there, measured 09.12.). Only ids from shared/markets.ts.
 */
export async function GET(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get('id') ?? ''
  const market = marketById(id)
  if (!market) return json({ error: 'unknown_market', message: 'Unknown market id' }, 400)
  try {
    const candles = parseOhlc(await cgGet(serverEnv(), `/coins/${market.id}/ohlc?vs_currency=usd&days=1`))
    const body: CandlesResponse = {
      id: market.id,
      symbol: market.symbol,
      intervalMin: intervalMinutes(candles),
      candles,
      readAt: Date.now(),
      source: 'CoinGecko',
    }
    return json(body, 200, 120)
  } catch (e) {
    return errorResponse(e)
  }
}
