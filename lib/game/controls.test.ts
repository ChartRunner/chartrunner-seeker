import { describe, expect, it } from 'vitest'
import { createFlickDetector, tiltFromGamma } from './controls'

describe('tiltFromGamma', () => {
  it('ignores the dead zone and missing values', () => {
    expect(tiltFromGamma(0.05)).toBe(0)
    expect(tiltFromGamma(null)).toBe(0)
    expect(tiltFromGamma(NaN)).toBe(0)
  })
  it('scales to -1..1', () => {
    expect(tiltFromGamma(0.5)).toBe(1)
    expect(tiltFromGamma(-2)).toBe(-1)
    expect(tiltFromGamma(0.29)).toBeCloseTo(0.5)
  })
})

describe('createFlickDetector', () => {
  it('fires once per flick and respects the cooldown', () => {
    const d = createFlickDetector(7, 450)
    expect(d(8, 0)).toBe(true)
    expect(d(9, 100)).toBe(false)
    expect(d(3, 600)).toBe(false)
    expect(d(8, 600)).toBe(true)
  })
})
