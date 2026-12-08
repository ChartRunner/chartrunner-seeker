/**
 * Widget streak: a run started from the home-screen widget counts once per local calendar day.
 * Consecutive days grow the streak; a missed day starts it over at 1.
 */
export interface Streak {
  /** Local day of the last counted widget run, YYYY-MM-DD. */
  lastDay: string | null
  days: number
  best: number
}

export const EMPTY_STREAK: Streak = { lastDay: null, days: 0, best: 0 }

export function localDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function dayDiff(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000)
}

export function recordWidgetRun(s: Streak, now: Date): Streak {
  const today = localDay(now)
  if (s.lastDay === today) return s
  const days = s.lastDay && dayDiff(s.lastDay, today) === 1 ? s.days + 1 : 1
  return { lastDay: today, days, best: Math.max(s.best, days) }
}

/** Streak still alive today (counted today or yesterday)? */
export function streakAlive(s: Streak, now: Date): boolean {
  if (!s.lastDay) return false
  const d = dayDiff(s.lastDay, localDay(now))
  return d === 0 || d === 1
}

/** Coin bonus multiplier for runs started from the widget: +10 % per streak day, at most +50 %. */
export function streakBonus(days: number): number {
  return 1 + Math.min(5, Math.max(0, days)) * 0.1
}
