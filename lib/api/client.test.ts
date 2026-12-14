import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppConfig } from '../../constants/app-config'
import { api } from './client'

const req = { address: 'a', message: 'm', signature: 's' }

describe('api client time limits', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('gives the Genesis POST 30 s, other calls 12 s', async () => {
    AppConfig.apiBase = 'https://api.test'
    const spy = vi.spyOn(AbortSignal, 'timeout')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ eligible: false, mint: null, claim: null }))),
    )
    await api.genesis(req)
    expect(spy).toHaveBeenLastCalledWith(30_000)
    await api.pulse().catch(() => undefined)
    expect(spy).toHaveBeenLastCalledWith(12_000)
    spy.mockRestore()
  })

  it('reports a timeout as such, not as no connection', async () => {
    AppConfig.apiBase = 'https://api.test'
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new DOMException('t', 'TimeoutError'))),
    )
    await expect(api.genesis(req)).rejects.toMatchObject({ code: 'timeout' })
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('Network request failed'))),
    )
    await expect(api.genesis(req)).rejects.toMatchObject({ code: 'offline' })
  })

  it('warm-up never throws', () => {
    AppConfig.apiBase = 'https://api.test'
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('x'))),
    )
    expect(() => api.warmGenesis()).not.toThrow()
  })
})
