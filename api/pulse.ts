import { MARKETS } from '../shared/markets'
import type { PulseResponse } from '../shared/types'
import { cgGet, parseMarkets } from '../server/coingecko'
import { errorResponse, json, serverEnv } from '../server/http'

/** GET /api/pulse: price, 24 h change and 7-day sparkline for every offered market. */
export async function GET(): Promise<Response> {
  try {
    const ids = MARKETS.map((m) => m.id).join(',')
    const raw = await cgGet(
      serverEnv(),
      `/coins/markets?vs_currency=usd&ids=${ids}&sparkline=true&price_change_percentage=24h`,
    )
    const symbols = Object.fromEntries(MARKETS.map((m) => [m.id, m.symbol]))
    const body: PulseResponse = { items: parseMarkets(raw, symbols), readAt: Date.now(), source: 'CoinGecko' }
    return json(body, 200, 60)
  } catch (e) {
    return errorResponse(e)
  }
}
