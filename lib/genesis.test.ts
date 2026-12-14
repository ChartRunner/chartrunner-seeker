import { describe, expect, it } from 'vitest'
import { extractSignature } from './genesis'

describe('extractSignature', () => {
  const msg = new Uint8Array([1, 2, 3])
  const sig = new Uint8Array(64).fill(7)
  it('accepts a bare signature', () => {
    expect(extractSignature(sig, msg)).toEqual(sig)
  })
  it('takes the signature off a signed message', () => {
    expect(extractSignature(new Uint8Array([...msg, ...sig]), msg)).toEqual(sig)
  })
  it('refuses other lengths', () => {
    expect(() => extractSignature(new Uint8Array(10), msg)).toThrow()
  })
})
