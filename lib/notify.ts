import * as Notifications from 'expo-notifications'
import type { AlertHit } from './alerts/alerts'
import { fmtPrice } from './format'

const REMINDER_ID = 'daily-run'

/**
 * Local daily reminder at 18:00 to keep the widget streak. Scheduled on the phone, no server and no push token.
 * Returns false when the user did not allow notifications.
 */
export async function enableDailyReminder(): Promise<boolean> {
  const perm = await Notifications.requestPermissionsAsync()
  if (!perm.granted) return false
  await Notifications.setNotificationChannelAsync('reminders', {
    name: 'Daily run reminder',
    importance: Notifications.AndroidImportance.DEFAULT,
  })
  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => undefined)
  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: {
      title: 'Your daily chart run is waiting',
      body: 'Tap Run on the widget to keep your streak.',
      data: { url: 'chartrunner-seeker://open?src=reminder' },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 18, minute: 0, channelId: 'reminders' },
  })
  return true
}

export async function disableDailyReminder(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => undefined)
}

/** Asks for the notification permission a price alert needs. False when the user said no. */
export async function allowAlerts(): Promise<boolean> {
  const perm = await Notifications.requestPermissionsAsync()
  if (!perm.granted) return false
  await Notifications.setNotificationChannelAsync('alerts', {
    name: 'Price alerts',
    importance: Notifications.AndroidImportance.HIGH,
  })
  return true
}

/** Shows one fired price alert now. The text names the price CoinGecko sent, never a rounded-up target. */
export async function notifyAlert(hit: AlertHit): Promise<void> {
  const { alert, price } = hit
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `${alert.symbol} ${alert.dir === 'above' ? 'rose to' : 'fell to'} ${fmtPrice(price)}`,
      body: `Your alert ${alert.dir} ${fmtPrice(alert.target)} fired. Price from CoinGecko. Tap to open ChartRunner.`,
      data: { url: 'chartrunner-seeker://open?src=alert' },
    },
    trigger: { channelId: 'alerts' },
  })
}
