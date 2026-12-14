import { AppState } from 'react-native'
import { recordWidgetRun } from '../streak/streak'
import { store } from '../store'
import { openOriginal } from './index'

/**
 * Wait until the app is in the foreground: a widget tap on a running app resumes the activity first, and a link
 * opened before that can get lost (Seeker test 14.12.: RUN showed only this app's home screen). Gives up after 3 s
 * and tries anyway.
 */
function whenActive(timeoutMs = 3000): Promise<void> {
  if (AppState.currentState === 'active') return Promise.resolve()
  return new Promise((resolve) => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') done()
    })
    const t = setTimeout(done, timeoutMs)
    function done() {
      clearTimeout(t)
      sub.remove()
      resolve()
    }
  })
}

let inflight: { at: number; p: Promise<void> } | null = null

/**
 * RUN from the widget, the reminder or an alert: count the widget streak, then hand over to the original ChartRunner.
 * Both the root layout's link listener (app already running) and the /open screen (cold start) call this; a second
 * call within 3 s joins the first instead of opening the browser twice.
 */
export function handOff(src: string | undefined, now = Date.now()): Promise<void> {
  if (inflight && now - inflight.at < 3000) return inflight.p
  const p = (async () => {
    if (src === 'widget') {
      await store.setStreak(recordWidgetRun(await store.streak(), new Date(now)))
      // Lazy import: the widget module pulls in react-native-android-widget, which the tests do not need.
      import('../../widgets/update').then((m) => m.refreshWidget()).catch(() => undefined)
    }
    await whenActive()
    await openOriginal()
  })()
  inflight = { at: now, p }
  return p
}

/** `chartrunner-seeker://open?src=widget` → `widget`; null for any other link. */
export function openLinkSrc(url: string): string | null {
  const m = /^chartrunner-seeker:\/\/\/?open(?:\?(.*))?$/.exec(url)
  if (!m) return null
  return new URLSearchParams(m[1] ?? '').get('src') ?? ''
}
