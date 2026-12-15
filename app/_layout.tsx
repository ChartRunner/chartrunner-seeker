import * as Notifications from 'expo-notifications'
import { Stack, router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { Linking } from 'react-native'
import 'react-native-reanimated'
import { AppProviders } from '@/components/app-providers'
import { C } from '@/constants/theme'
import { handOff, openLinkSrc } from '@/lib/original/handoff'

let initialHandled = false

export default function RootLayout() {
  // A tap on the daily reminder opens the screen it points to (RUN into the original ChartRunner).
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = r.notification.request.content.data?.url
      if (typeof url === 'string' && url.startsWith('chartrunner-seeker://'))
        router.push(url.replace('chartrunner-seeker://', '/'))
    })
    return () => sub.remove()
  }, [])
  // App already running: a widget RUN arrives as a link event. Hand over to the original ChartRunner here, without
  // relying on the router reaching /open (Seeker test 14.12.: a warm tap showed only this app's home screen).
  useEffect(() => {
    const sub = Linking.addEventListener('url', ({ url }) => {
      const src = openLinkSrc(url)
      if (src !== null) handOff(src).catch(() => undefined)
    })
    // Cold start: the link that launched the app (or, after Android killed the process but kept the task, the widget
    // link that plugins/with-new-intent-url.js keeps as the activity's intent). Once per JS runtime, so a re-created
    // activity does not open the browser again. The router did not always reach /open with it (Seeker test 15.12.:
    // a widget RUN on a stopped app showed only the home screen), so hand over here too; /open joins the same call.
    if (initialHandled) return () => sub.remove()
    initialHandled = true
    Linking.getInitialURL()
      .then((url) => {
        const src = url ? openLinkSrc(url) : null
        if (src !== null) return handOff(src)
      })
      .catch(() => undefined)
    return () => sub.remove()
  }, [])
  return (
    <AppProviders>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.ground } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="run" options={{ gestureEnabled: false }} />
        <Stack.Screen name="open" />
      </Stack>
      <StatusBar style="light" />
    </AppProviders>
  )
}
