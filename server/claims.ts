/**
 * Where SGT claims are recorded: one key per SGT mint, value = the wallet that claimed it.
 * Solana Mobile's guidance: record the mint, not just yes/no, because an SGT can move between wallets.
 *
 * Backend: any Upstash-compatible Redis REST endpoint (Vercel's KV integration sets KV_REST_API_URL / _TOKEN).
 * Without one, claims are reported as `not_recorded` instead of pretending they were saved.
 */
export interface ClaimStore {
  /** Stores mint -> wallet if the mint is free. Returns the wallet that owns the claim afterwards. */
  claim(mint: string, wallet: string): Promise<{ owner: string; created: boolean }>
}

export function claimStoreFromEnv(
  env: Record<string, string | undefined>,
  fetchImpl: typeof fetch = fetch,
): ClaimStore | null {
  const url = env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL
  const token = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  const call = async (cmd: string[]): Promise<unknown> => {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(cmd),
      signal: AbortSignal.timeout(5_000),
    })
    if (!res.ok) throw new Error(`claim store answered ${res.status}`)
    return ((await res.json()) as { result?: unknown }).result
  }
  return {
    async claim(mint, wallet) {
      const key = `sgt-claim:${mint}`
      const created = (await call(['SET', key, wallet, 'NX'])) === 'OK'
      const owner = await call(['GET', key])
      if (typeof owner !== 'string') throw new Error('claim store returned no owner')
      return { owner, created }
    },
  }
}
