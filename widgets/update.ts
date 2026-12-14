import { createElement } from 'react'
import { requestWidgetUpdate } from 'react-native-android-widget'
import { runAlerts } from '../lib/alerts/run'
import { api } from '../lib/api/client'
import { streakAlive } from '../lib/streak/streak'
import { store } from '../lib/store'
import { WIDGET_MARKETS } from '../shared/markets'
import { PulseWidget, WIDGET_NAME, type PulseWidgetProps } from './PulseWidget'
import { RUNNER_WIDGET, RunnerWidget } from './RunnerWidget'
import { STREAK_WIDGET, StreakWidget } from './StreakWidget'
import { streakView, type StreakView } from './streakView'

/** Widget props from the last stored pulse, optionally after a fresh read. Never invents a price. */
export async function widgetProps(fetchFresh: boolean): Promise<PulseWidgetProps> {
  let error: string | null = null
  if (fetchFresh) {
    try {
      const fresh = await api.pulse()
      await store.setPulse(fresh)
      await runAlerts(fresh).catch(() => undefined)
    } catch (e) {
      error = (e as Error).message
    }
  }
  const pulse = await store.pulse()
  const streak = await store.streak()
  const wanted = new Set<string>(WIDGET_MARKETS)
  return {
    items: (pulse?.items ?? []).filter((i) => wanted.has(i.id)),
    readAt: pulse?.readAt ?? null,
    streakDays: streakAlive(streak, new Date()) ? streak.days : 0,
    error,
  }
}

export async function streakProps(): Promise<{ v: StreakView }> {
  return { v: streakView(await store.streak(), new Date()) }
}

/** The Runner widget wears the Genesis colours while the Genesis skin is unlocked and selected. */
export async function runnerProps(): Promise<{ genesis: boolean }> {
  const s = await store.skin()
  return { genesis: !!s.genesis && s.selected === 'genesis' }
}

/** Redraw all three widgets from the app (after fresh prices, a counted run or a skin change). */
export async function refreshWidget(): Promise<void> {
  const [pulse, streak, runner] = await Promise.all([widgetProps(false), streakProps(), runnerProps()])
  await Promise.all([
    requestWidgetUpdate({ widgetName: WIDGET_NAME, renderWidget: () => createElement(PulseWidget, pulse) }),
    requestWidgetUpdate({ widgetName: STREAK_WIDGET, renderWidget: () => createElement(StreakWidget, streak) }),
    requestWidgetUpdate({ widgetName: RUNNER_WIDGET, renderWidget: () => createElement(RunnerWidget, runner) }),
  ])
}
