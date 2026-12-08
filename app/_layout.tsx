import * as Notifications from 'expo-notifications'
import { Stack, router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import 'react-native-reanimated'
import { AppProviders } from '@/components/app-providers'
import { C } from '@/constants/theme'

export default function RootLayout() {
  // A tap on the daily reminder opens the run it points to.
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = r.notification.request.content.data?.url
      if (typeof url === 'string' && url.startsWith('chartrunner-seeker://run'))
        router.push(url.replace('chartrunner-seeker://', '/'))
    })
    return () => sub.remove()
  }, [])
  return (
    <AppProviders>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.ground } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="run" options={{ gestureEnabled: false }} />
      </Stack>
      <StatusBar style="light" />
    </AppProviders>
  )
}
