import { localDay, streakAlive, streakBonus, type Streak } from '../lib/streak/streak'

export interface StreakView {
  days: string
  line: string
  /** "+20% bonus", or empty without a live streak. */
  bonus: string
  /** Banked $CHART. This app has no ChartRunner account, so it never knows a balance: always the guest dash. */
  chart: string
  chartLabel: string
}

/**
 * Text of the Streak widget, as the Store app's StreakWidgetProvider (chartrunner-v2 PR #585) lays it out.
 * $CHART lives in the signed-in ChartRunner account; this app never sees it, so it shows a dash and the sign-in hint,
 * never 0.
 */
export function streakView(s: Streak, now: Date): StreakView {
  const guest = { chart: '–', chartLabel: 'Sign in to bank\n$CHART' }
  if (!s.lastDay) return { days: '–', line: 'Tap to start your streak', bonus: '', ...guest }
  const alive = streakAlive(s, now)
  const days = alive ? s.days : 0
  const doneToday = alive && s.lastDay === localDay(now)
  const pct = alive ? Math.round((streakBonus(days) - 1) * 100) : 0
  return {
    days: days === 1 ? '1 day' : `${days} days`,
    line: doneToday ? 'Done today' : alive ? `Run today to make it ${days + 1}` : 'Streak over · tap to start again',
    bonus: pct > 0 ? `+${pct}% bonus` : '',
    ...guest,
  }
}
