import { describe, expect, it } from 'vitest'
import { streakView } from './streakView'

const now = new Date(2026, 11, 15, 12)

describe('streak widget text', () => {
  it('never shows a $CHART number: guest dash and sign-in hint', () => {
    const v = streakView({ lastDay: '2026-12-15', days: 3, best: 3 }, now)
    expect(v.chart).toBe('–')
    expect(v.chartLabel).toContain('Sign in to bank')
  })

  it('done today with bonus', () => {
    const v = streakView({ lastDay: '2026-12-15', days: 3, best: 3 }, now)
    expect(v).toMatchObject({ days: '3 days', line: 'Done today', bonus: '+30% bonus' })
  })

  it('open today after yesterday', () => {
    const v = streakView({ lastDay: '2026-12-14', days: 1, best: 4 }, now)
    expect(v).toMatchObject({ days: '1 day', line: 'Run today to make it 2', bonus: '+10% bonus' })
  })

  it('a missed day ends the streak', () => {
    const v = streakView({ lastDay: '2026-12-10', days: 5, best: 5 }, now)
    expect(v).toMatchObject({ days: '0 days', bonus: '' })
  })

  it('no streak yet', () => {
    expect(streakView({ lastDay: null, days: 0, best: 0 }, now).days).toBe('–')
  })
})
