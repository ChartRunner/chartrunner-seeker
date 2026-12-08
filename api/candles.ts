import { marketById } from '../shared/markets'
import type { CandlesResponse } from '../shared/types'
import { cgGet, intervalMinutes, parseOhlc } from '../server/coingecko'
import { errorResponse, json, serverEnv } from '../server/http'

/**
 * GET /api/candles?id=solana : the last 2 days of 30-minute candles from `/coins/{id}/ohlc`
 * (CoinGecko returns 30-minute candles for 1-2 days). Only ids from shared/markets.ts.
 */
export async function GET(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get('id') ?? ''
  const market = marketById(id)
  if (!market) return json({ error: 'unknown_market', message: 'Unknown market id' }, 400)
  try {
    const candles = parseOhlc(await cgGet(serverEnv(), `/coins/${market.id}/ohlc?vs_currency=usd&days=2`))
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
