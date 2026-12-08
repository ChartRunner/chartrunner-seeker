import { describe, expect, it } from 'vitest'
import { EMPTY_STREAK, recordWidgetRun, streakAlive, streakBonus } from './streak'

const day = (d: number) => new Date(2026, 11, d, 12)

describe('widget streak', () => {
  it('counts once per day and grows on consecutive days', () => {
    let s = recordWidgetRun(EMPTY_STREAK, day(9))
    s = recordWidgetRun(s, day(9))
    expect(s.days).toBe(1)
    s = recordWidgetRun(s, day(10))
    expect(s.days).toBe(2)
  })
  it('starts over after a missed day and keeps the best', () => {
    let s = recordWidgetRun(recordWidgetRun(EMPTY_STREAK, day(9)), day(10))
    s = recordWidgetRun(s, day(12))
    expect(s).toEqual({ lastDay: '2026-12-12', days: 1, best: 2 })
  })
  it('crosses month ends', () => {
    const s = recordWidgetRun(recordWidgetRun(EMPTY_STREAK, new Date(2026, 11, 31, 9)), new Date(2027, 0, 1, 9))
    expect(s.days).toBe(2)
  })
  it('is alive today and yesterday only', () => {
    const s = recordWidgetRun(EMPTY_STREAK, day(9))
    expect(streakAlive(s, day(10))).toBe(true)
    expect(streakAlive(s, day(11))).toBe(false)
  })
  it('caps the bonus at +50 %', () => {
    expect(streakBonus(0)).toBe(1)
    expect(streakBonus(3)).toBeCloseTo(1.3)
    expect(streakBonus(9)).toBeCloseTo(1.5)
  })
})
