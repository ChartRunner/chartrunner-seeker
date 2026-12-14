import { createElement } from 'react'
import { requestWidgetUpdate } from 'react-native-android-widget'
import { runAlerts } from '../lib/alerts/run'
import { api } from '../lib/api/client'
import { streakAlive } from '../lib/streak/streak'
import { store } from '../lib/store'
import { WIDGET_MARKETS } from '../shared/markets'
import { PulseWidget, WIDGET_NAME, type PulseWidgetProps } from './PulseWidget'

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

/** Redraw the widget from the app (after the app read fresh prices). */
export async function refreshWidget(): Promise<void> {
  const props = await widgetProps(false)
  await requestWidgetUpdate({ widgetName: WIDGET_NAME, renderWidget: () => createElement(PulseWidget, props) })
}
