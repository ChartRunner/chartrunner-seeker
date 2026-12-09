import type { CandlesResponse, GenesisClaimRequest, GenesisClaimResponse, PulseResponse } from '../../shared/types'
import { AppConfig } from '../../constants/app-config'

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

async function call<T>(path: string, init?: RequestInit, timeoutMs = 12_000): Promise<T> {
  if (!AppConfig.apiBase)
    throw new ApiError('not_configured', 'API address missing in this build (EXPO_PUBLIC_API_BASE)')
  let res: Response
  try {
    res = await fetch(`${AppConfig.apiBase}${path}`, { ...init, signal: AbortSignal.timeout(timeoutMs) })
  } catch (e) {
    if ((e as Error)?.name === 'TimeoutError')
      throw new ApiError('timeout', 'The ChartRunner server took too long, try again')
    throw new ApiError('offline', 'No connection to the ChartRunner server')
  }
  const body = (await res.json().catch(() => null)) as (T & { error?: string; message?: string }) | null
  if (!res.ok || !body)
    throw new ApiError(body?.error ?? `http_${res.status}`, body?.message ?? `Server answered ${res.status}`)
  return body
}

export const api = {
  pulse: () => call<PulseResponse>('/api/pulse'),
  candles: (id: string) => call<CandlesResponse>(`/api/candles?id=${encodeURIComponent(id)}`),
  // The first call after a deploy starts the function and loads the Genesis package plus a mainnet read;
  // measured above the 12 s default (emulator, 09.12.), hence a longer limit for this call only.
  genesis: (req: GenesisClaimRequest) =>
    call<GenesisClaimResponse>(
      '/api/genesis',
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(req) },
      30_000,
    ),
  /**
   * Starts the Genesis function and loads its package (GET answers 405 by design, no RPC call), so the
   * POST after connect and signing finds it warm. Fire and forget: the result is never shown.
   */
  warmGenesis: () => {
    if (!AppConfig.apiBase) return
    fetch(`${AppConfig.apiBase}/api/genesis`, { signal: AbortSignal.timeout(30_000) }).catch(() => undefined)
  },
}
