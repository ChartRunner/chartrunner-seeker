import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Btn } from '../components/Btn'
import { C, F, track } from '../constants/theme'
import { openOriginal } from '../lib/original'
import { store } from '../lib/store'
import { recordWidgetRun } from '../lib/streak/streak'
import { refreshWidget } from '../widgets/update'

/** Target of the widget's RUN: counts the daily streak, then hands over to the original ChartRunner. */
export default function Open() {
  const { src } = useLocalSearchParams<{ src?: string }>()
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    const go = async () => {
      if (src === 'widget') {
        const next = recordWidgetRun(await store.streak(), new Date())
        await store.setStreak(next)
        refreshWidget().catch(() => undefined)
      }
      try {
        await openOriginal()
        router.replace('/')
      } catch (e) {
        setErr((e as Error).message)
      }
    }
    void go()
  }, [src])

  return (
    <View style={st.screen}>
      <Text style={st.h}>OPENING CHARTRUNNER</Text>
      {err && (
        <>
          <Text style={st.err}>Could not open the ChartRunner app: {err}</Text>
          <Btn label="Back" ghost onPress={() => router.replace('/')} />
        </>
      )}
    </View>
  )
}

const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.ground, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  h: { color: C.signal, fontFamily: F.monoSemi, fontSize: 13, letterSpacing: track(13) * 3 },
  err: { color: C.down, fontFamily: F.sans, fontSize: 14, textAlign: 'center' },
})
