import { describe, expect, it } from 'vitest'
import { errorKind, GET } from './genesis'

describe('errorKind', () => {
  it('never carries the message, which can quote the RPC URL with its key', () => {
    const e = Object.assign(new TypeError('fetch failed https://rpc.example/?api-key=SECRET'), { code: 'ECONNRESET' })
    expect(errorKind(e)).toBe('TypeError/ECONNRESET')
    expect(errorKind(e)).not.toContain('SECRET')
  })
  it('strips a code that is not a short constant', () => {
    const e = Object.assign(new Error('x'), { code: 'https://rpc.example/?api-key=SECRET' })
    expect(errorKind(e)).not.toContain('/?')
    expect(errorKind(e).length).toBeLessThanOrEqual(46)
  })
  it('names a missing module apart from an RPC failure', () => {
    const e = Object.assign(new Error("Cannot find package '@solana-mobile/skr-genesis-token'"), {
      code: 'ERR_MODULE_NOT_FOUND',
    })
    expect(errorKind(e)).toBe('Error/ERR_MODULE_NOT_FOUND')
  })
})

describe('GET /api/genesis', () => {
  // Vitest runs modules in a vm without dynamic import(), so the load result itself is measured on the deployment.
  it('answers 405 and reports the package load as loaded or a failure kind', async () => {
    const res = await GET()
    expect(res.status).toBe(405)
    expect(((await res.json()) as { lib: string }).lib).toMatch(/^(loaded|failed: [A-Za-z]+(\/[A-Za-z0-9_-]+)?)$/)
  })
})
