import * as Notifications from 'expo-notifications'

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
      data: { url: 'chartrunner-seeker://run?id=solana&src=reminder' },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 18, minute: 0, channelId: 'reminders' },
  })
  return true
}

export async function disableDailyReminder(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => undefined)
}
