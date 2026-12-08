import { describe, expect, it } from 'vitest'
import { boostFromCadence, cadence, stepMode } from './cadence'

describe('cadence', () => {
  it('computes steps per minute over the window', () => {
    expect(
      cadence([
        { steps: 0, atMs: 0 },
        { steps: 25, atMs: 10_000 },
      ]),
    ).toBeCloseTo(150)
  })
  it('is 0 without enough samples', () => {
    expect(cadence([{ steps: 5, atMs: 0 }])).toBe(0)
  })
  it('maps cadence to boost and mode', () => {
    expect(boostFromCadence(90)).toBe(0)
    expect(boostFromCadence(125)).toBeCloseTo(0.5)
    expect(boostFromCadence(200)).toBe(1)
    expect(stepMode(30)).toBe('still')
    expect(stepMode(110)).toBe('walk')
    expect(stepMode(160)).toBe('jog')
  })
})
