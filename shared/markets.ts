/**
 * The markets the app offers. CoinGecko coin ids, checked against coingecko.com/en/coins/<id>.
 * The server answers only for these ids, so it can never be used as an open CoinGecko proxy.
 */
export interface Market {
  id: string
  symbol: string
  name: string
}

export const MARKETS: readonly Market[] = [
  { id: 'solana', symbol: 'SOL', name: 'Solana' },
  { id: 'seeker', symbol: 'SKR', name: 'Seeker' },
  { id: 'jupiter-exchange-solana', symbol: 'JUP', name: 'Jupiter' },
  { id: 'bonk', symbol: 'BONK', name: 'Bonk' },
]

/** Markets shown on the home-screen widget. */
export const WIDGET_MARKETS = ['solana', 'seeker'] as const

export function marketById(id: string): Market | undefined {
  return MARKETS.find((m) => m.id === id)
}
