import type { PulseResponse } from '../../shared/types'
import { notifyAlert } from '../notify'
import { store } from '../store'
import { checkAlerts, type AlertHit } from './alerts'

/**
 * Checks the stored alerts against a fresh pulse and notifies the ones it reached. Called wherever the app reads
 * prices: the start screen (every 60 s while open) and the widget (when Android redraws it, about every 30 min).
 * The alert is removed before the notification is sent, so two readers at once cannot fire it twice in a row.
 */
export async function runAlerts(pulse: PulseResponse): Promise<AlertHit[]> {
  const alerts = await store.alerts()
  if (!alerts.length) return []
  const { hits, kept } = checkAlerts(alerts, pulse.items)
  if (!hits.length) return []
  await store.setAlerts(kept)
  for (const h of hits) await notifyAlert(h).catch(() => undefined)
  return hits
}
