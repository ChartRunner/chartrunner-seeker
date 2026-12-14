import * as Notifications from 'expo-notifications'
import { Stack, router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import 'react-native-reanimated'
import { AppProviders } from '@/components/app-providers'
import { C } from '@/constants/theme'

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
