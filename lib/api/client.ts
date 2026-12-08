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

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  if (!AppConfig.apiBase)
    throw new ApiError('not_configured', 'API address missing in this build (EXPO_PUBLIC_API_BASE)')
  let res: Response
  try {
    res = await fetch(`${AppConfig.apiBase}${path}`, { ...init, signal: AbortSignal.timeout(12_000) })
  } catch {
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
  genesis: (req: GenesisClaimRequest) =>
    call<GenesisClaimResponse>('/api/genesis', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(req),
    }),
}
