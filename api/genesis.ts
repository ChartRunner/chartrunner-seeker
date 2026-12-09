import { pathToFileURL } from 'node:url'
import type { getSeekerGenesisTokens as GetSgts } from '@solana-mobile/skr-genesis-token'
import { address, createSolanaRpc, getPublicKeyFromAddress, signatureBytes, verifySignature } from '@solana/kit'
import { genesisMessageFresh, parseGenesisMessage } from '../shared/genesisMessage'
import type { GenesisClaimRequest, GenesisClaimResponse } from '../shared/types'
import { claimStoreFromEnv } from '../server/claims'
import { json, serverEnv } from '../server/http'

// @solana-mobile/skr-genesis-token is ESM only, and Vercel compiles api/ to CommonJS, where a static import
// becomes require() and the function dies with ERR_REQUIRE_ESM (measured 09.12.). TypeScript would also turn
// a plain import() into require() under CommonJS, so the import goes through Function to stay a real import().
// A bare specifier inside that Function did not resolve on Vercel (GET probe 09.12. 12:56 UTC:
// ERR_MODULE_NOT_FOUND), so the path comes from require.resolve (the package exports a plain `default`
// entry, which CommonJS resolution accepts) and is imported as a file URL. vercel.json ships the files.
const importEsm = new Function('s', 'return import(s)') as (s: string) => Promise<unknown>
async function loadGetSgts(): Promise<typeof GetSgts> {
  const file = pathToFileURL(require.resolve('@solana-mobile/skr-genesis-token')).href
  const m = (await importEsm(file)) as { getSeekerGenesisTokens: typeof GetSgts }
  return m.getSeekerGenesisTokens
}

/**
 * Error kind for the log: name and Node error code only, never the message, because the RPC URL carries a key and
 * fetch/RPC errors can quote it. `code` is a short constant such as ERR_MODULE_NOT_FOUND or a SolanaError number.
 */
export function errorKind(e: unknown): string {
  if (!(e instanceof Error)) return typeof e
  const code = (e as { code?: unknown }).code
  const safe =
    typeof code === 'string' || typeof code === 'number'
      ? String(code)
          .replace(/[^A-Za-z0-9_-]/g, '')
          .slice(0, 40)
      : ''
  return safe ? `${e.name}/${safe}` : e.name
}

/**
 * GET /api/genesis: 405, plus whether the ESM package loads in this deployment (no RPC call, no secret).
 * Measures the import path on its own, so a failed POST can be told apart from an RPC failure.
 */
export async function GET(): Promise<Response> {
  let lib = 'loaded'
  try {
    await loadGetSgts()
  } catch (e) {
    lib = `failed: ${errorKind(e)}`
  }
  return json({ error: 'method', message: 'Use POST', lib }, 405)
}

const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

/**
 * POST /api/genesis : checks that the caller owns the wallet (Ed25519 signature over our message), reads its
 * Seeker Genesis Tokens from mainnet, and records the first SGT mint as claimed by this wallet.
 */
export async function POST(request: Request): Promise<Response> {
  let body: GenesisClaimRequest
  try {
    body = (await request.json()) as GenesisClaimRequest
  } catch {
    return json({ error: 'bad_request', message: 'Body is not JSON' }, 400)
  }
  if (typeof body?.message !== 'string' || typeof body?.signature !== 'string' || typeof body?.address !== 'string')
    return json({ error: 'bad_request', message: 'address, message and signature are required' }, 400)

  let messageBytes: Uint8Array
  let sig: Uint8Array
  try {
    messageBytes = fromB64(body.message)
    sig = fromB64(body.signature)
  } catch {
    return json({ error: 'bad_request', message: 'message and signature must be base64' }, 400)
  }
  const parsed = parseGenesisMessage(new TextDecoder().decode(messageBytes))
  if (!parsed || parsed.address !== body.address)
    return json({ error: 'bad_message', message: 'Not the ChartRunner Seeker sign-in message' }, 400)
  if (!genesisMessageFresh(parsed.issuedAt, Date.now()))
    return json({ error: 'expired', message: 'Message is older than 10 minutes, sign again' }, 400)
  if (sig.length !== 64) return json({ error: 'bad_signature', message: 'Signature must be 64 bytes' }, 400)

  const wallet = address(body.address)
  const key = await getPublicKeyFromAddress(wallet)
  if (!(await verifySignature(key, signatureBytes(sig), messageBytes)))
    return json({ error: 'bad_signature', message: 'Signature does not match the wallet' }, 401)

  const env = serverEnv()
  const rpcUrl = env.SOLANA_RPC_URL
  if (!rpcUrl) return json({ error: 'not_configured', message: 'SOLANA_RPC_URL is not set' }, 500)
  let getSeekerGenesisTokens: typeof GetSgts
  try {
    getSeekerGenesisTokens = await loadGetSgts()
  } catch (e) {
    console.error('genesis lib load failed:', errorKind(e))
    return json({ error: 'lib', message: 'Genesis check not available' }, 500)
  }
  let mints: string[]
  try {
    mints = (await getSeekerGenesisTokens(createSolanaRpc(rpcUrl), wallet)).map((t) => t.mint)
  } catch (e) {
    console.error('genesis rpc failed:', errorKind(e))
    return json({ error: 'rpc', message: 'Could not read Solana' }, 502)
  }
  if (mints.length === 0) {
    const none: GenesisClaimResponse = { eligible: false, mint: null, claim: null }
    return json(none)
  }

  const store = claimStoreFromEnv(env)
  if (!store) return json({ eligible: true, mint: mints[0], claim: 'not_recorded' } satisfies GenesisClaimResponse)
  try {
    // A wallet may hold several SGTs; take the first one that is free or already this wallet's.
    for (const mint of mints) {
      const { owner, created } = await store.claim(mint, body.address)
      if (owner === body.address)
        return json({ eligible: true, mint, claim: created ? 'new' : 'same_wallet' } satisfies GenesisClaimResponse)
    }
    return json({ eligible: true, mint: mints[0], claim: 'other_wallet' } satisfies GenesisClaimResponse)
  } catch (e) {
    console.error('genesis claim store failed:', errorKind(e))
    return json({ error: 'store', message: 'Claim store failed' }, 502)
  }
}
