import { buildGenesisMessage } from '../shared/genesisMessage'
import type { GenesisClaimResponse } from '../shared/types'
import { api } from './api/client'

const toB64 = (b: Uint8Array) => {
  let s = ''
  for (const x of b) s += String.fromCharCode(x)
  return btoa(s)
}

function nonce(): string {
  const b = new Uint8Array(12)
  crypto.getRandomValues(b)
  return Array.from(b, (x) => x.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 16)
}

/**
 * Wallets answer sign-message with either the 64-byte signature or the message with the signature appended.
 * Anything else is refused rather than guessed.
 */
export function extractSignature(signed: Uint8Array, message: Uint8Array): Uint8Array {
  if (signed.length === 64) return signed
  if (signed.length === message.length + 64) return signed.slice(message.length)
  throw new Error(`Unexpected signature length ${signed.length}`)
}

/** Sign our message with the connected wallet and ask the server whether it holds a Seeker Genesis Token. */
export async function claimGenesis(
  address: string,
  signMessages: (m: Uint8Array) => Promise<Uint8Array>,
): Promise<GenesisClaimResponse> {
  const message = new TextEncoder().encode(buildGenesisMessage(address, new Date(), nonce()))
  const signature = extractSignature(await signMessages(message), message)
  return api.genesis({ address, message: toB64(message), signature: toB64(signature) })
}
