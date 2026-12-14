/** One OHLC candle. `t` is the candle's open time in ms since epoch (CoinGecko's own value). */
export interface Candle {
  t: number
  o: number
  h: number
  l: number
  c: number
}

/** Price line for one market, as the server read it from CoinGecko. */
export interface PulseItem {
  id: string
  symbol: string
  /** USD price. */
  price: number
  /** 24 h change in percent, or null when CoinGecko did not send one. */
  change24h: number | null
  /** When CoinGecko last updated this price (ms). */
  updatedAt: number
  /** Hourly prices of the last 7 days, oldest first (may be empty). */
  spark: number[]
}

export interface PulseResponse {
  items: PulseItem[]
  /** When our server read CoinGecko (ms). */
  readAt: number
  source: 'CoinGecko'
}

export interface CandlesResponse {
  id: string
  symbol: string
  /** Candle length in minutes, derived from the data (CoinGecko chooses it from `days`). */
  intervalMin: number
  candles: Candle[]
  readAt: number
  source: 'CoinGecko'
}

export interface GenesisClaimRequest {
  /** Wallet address (base58). */
  address: string
  /** The exact message the wallet signed, base64. */
  message: string
  /** Ed25519 signature over `message`, base64. */
  signature: string
}

export interface GenesisClaimResponse {
  /** True when the wallet holds at least one Seeker Genesis Token. */
  eligible: boolean
  /** The SGT mint that unlocked the skin, if any. */
  mint: string | null
  /**
   * `new`: this mint unlocked the skin for this wallet now.
   * `same_wallet`: this mint was already claimed by this wallet.
   * `other_wallet`: this mint was already claimed by another wallet; no skin.
   * `not_recorded`: eligible, but the server has no claim store configured, so the claim was not saved.
   */
  claim: 'new' | 'same_wallet' | 'other_wallet' | 'not_recorded' | null
}

export interface ApiError {
  error: string
  message: string
}
