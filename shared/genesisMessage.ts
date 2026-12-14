/**
 * The message a wallet signs to unlock the Seeker Genesis skin. Signing it moves no funds and sends no transaction.
 * App and server build and parse it with the same code, so the server checks exactly what the user saw.
 */
export const GENESIS_DOMAIN = 'seeker.chartrunner.xyz'
export const GENESIS_MAX_AGE_MS = 10 * 60_000

export function buildGenesisMessage(address: string, issuedAt: Date, nonce: string): string {
  return [
    `${GENESIS_DOMAIN} asks you to prove you own this wallet.`,
    '',
    'Purpose: unlock the Seeker Genesis skin in ChartRunner Seeker.',
    'This signature moves no funds and sends no transaction.',
    '',
    `Wallet: ${address}`,
    `Issued At: ${issuedAt.toISOString()}`,
    `Nonce: ${nonce}`,
  ].join('\n')
}

export interface ParsedGenesisMessage {
  address: string
  issuedAt: number
  nonce: string
}

/** Returns null unless the text is exactly what buildGenesisMessage produces. */
export function parseGenesisMessage(text: string): ParsedGenesisMessage | null {
  const wallet = /^Wallet: ([1-9A-HJ-NP-Za-km-z]{32,44})$/m.exec(text)?.[1]
  const issued = /^Issued At: (\S+)$/m.exec(text)?.[1]
  const nonce = /^Nonce: ([A-Za-z0-9]{8,64})$/m.exec(text)?.[1]
  if (!wallet || !issued || !nonce) return null
  const issuedAt = Date.parse(issued)
  if (!Number.isFinite(issuedAt)) return null
  if (buildGenesisMessage(wallet, new Date(issuedAt), nonce) !== text) return null
  return { address: wallet, issuedAt, nonce }
}

export function genesisMessageFresh(issuedAt: number, now: number): boolean {
  return issuedAt <= now + 60_000 && now - issuedAt <= GENESIS_MAX_AGE_MS
}
