import { describe, expect, it } from 'vitest'
import { fmtPct, fmtPrice } from './format'

describe('format', () => {
  it('shows a dash instead of a made-up number', () => {
    expect(fmtPrice(null)).toBe('–')
    expect(fmtPrice(NaN)).toBe('–')
    expect(fmtPct(undefined)).toBe('–')
  })
  it('formats prices and percents', () => {
    expect(fmtPrice(142.456)).toBe('$142.46')
    expect(fmtPrice(0.02346)).toBe('$0.0235')
    expect(fmtPrice(0.0000234)).toBe('$0.0000234')
    expect(fmtPct(1.234)).toBe('+1.23%')
    expect(fmtPct(-0.5)).toBe('-0.50%')
    // bekannter Fall 09.12. (SKR): -0.004 % zeigte '-0.00%'
    expect(fmtPct(-0.004)).toBe('0.00%')
    expect(fmtPct(0.004)).toBe('0.00%')
    expect(fmtPct(-0)).toBe('0.00%')
  })
})
