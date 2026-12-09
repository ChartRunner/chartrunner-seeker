import { useQuery } from '@tanstack/react-query'
import { router, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Pressable, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Attribution } from '../components/Attribution'
import { Btn } from '../components/Btn'
import { GameCanvas } from '../components/GameCanvas'
import { C, MONO } from '../constants/theme'
import { api } from '../lib/api/client'
import { fmtAsOf, fmtPct } from '../lib/format'
import { DT, LIVES, createRun, result, step, type RunResult, type RunState } from '../lib/game/sim'
import { useMotionInput } from '../lib/game/useMotionInput'
import { usePedometer } from '../lib/steps/usePedometer'
import { recordWidgetRun, streakBonus } from '../lib/streak/streak'
import { store, type SkinId } from '../lib/store'
import { marketById } from '../shared/markets'

export default function RunScreen() {
  const { id = 'solana', src } = useLocalSearchParams<{ id?: string; src?: string }>()
  const market = marketById(id) ?? marketById('solana')!
  const { width, height } = useWindowDimensions()
  const candles = useQuery({
    queryKey: ['candles', market.id],
    queryFn: () => api.candles(market.id),
    staleTime: 60_000,
  })

  const [run, setRun] = useState<RunState | null>(null)
  const [done, setDone] = useState<RunResult | null>(null)
  const [skin, setSkin] = useState<SkinId>('runner')
  const [jog, setJog] = useState(false)
  const [bonus, setBonus] = useState(1)
  const [best, setBest] = useState<number | null>(null)

  const playing = !!run && !done
  const { input, available: motion, queueJump } = useMotionInput(playing)
  const pedo = usePedometer(playing && jog)

  useEffect(() => {
    store.skin().then((s) => setSkin(s.genesis ? s.selected : 'runner'))
    store.jog().then(setJog)
    store.best().then((b) => setBest(b[market.id] ?? null))
    if (src === 'widget') {
      // A run started from the widget counts toward the daily streak.
      store.streak().then(async (s) => {
        const next = recordWidgetRun(s, new Date())
        await store.setStreak(next)
        setBonus(streakBonus(next.days))
      })
    }
  }, [market.id, src])

  // The loop owns the sim state in a ref; React state only mirrors it for drawing.
  const stateRef = useRef<RunState | null>(null)
  const start = useCallback(() => {
    if (!candles.data || candles.data.candles.length < 8) return
    const s = createRun(candles.data.candles)
    stateRef.current = s
    setDone(null)
    setRun(s)
  }, [candles.data])

  // Fixed-step loop: the sim advances in DT ticks whatever the frame rate.
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = Date.now()
    let acc = 0
    const frame = () => {
      const now = Date.now()
      acc = Math.min(0.25, acc + (now - last) / 1000)
      last = now
      let s = stateRef.current
      while (s && acc >= DT && !s.over) {
        const jump = input.current.jumpQueued
        input.current.jumpQueued = false
        s = step(s, { tilt: input.current.tilt, jump, boost: pedo.boost.current })
        acc -= DT
      }
      if (s) {
        stateRef.current = s
        setRun(s)
        if (s.over) {
          const r = result(s)
          const scored = { ...r, score: Math.round(r.score * bonus) }
          setDone(scored)
          store.best().then((b) => {
            if ((b[market.id] ?? 0) < scored.score) store.setBest({ ...b, [market.id]: scored.score })
          })
          return
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [playing, input, pedo.boost, bonus, market.id])

  // Opened from the widget there is no screen to go back to; then go home.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'))

  const share = async () => {
    if (!done || !candles.data) return
    await Share.share({
      message:
        `I ran ${done.candlesRun} real ${market.symbol} candles on ChartRunner Seeker: ${done.score} points, ` +
        `${done.coins} coins. ${market.symbol} moved ${fmtPct(done.marketMovePct)} over that stretch ` +
        `(data provided by CoinGecko). Practice mode, no money involved.`,
    })
  }

  if (candles.isError)
    return (
      <Shell>
        <Text style={st.err}>Market data unavailable: {(candles.error as Error).message}</Text>
        <Btn label="Back" onPress={goBack} />
      </Shell>
    )
  if (!candles.data)
    return (
      <Shell>
        <Text style={st.dim}>Loading {market.symbol} candles…</Text>
        <Btn label="Back" onPress={goBack} ghost />
      </Shell>
    )
  if (!run) {
    // Start screen: the run begins only on a tap, so the player is ready to tilt (09.12.: before this the
    // screen waited for a run that nothing started).
    const enough = candles.data.candles.length >= 8
    return (
      <Shell>
        <Text style={st.hudBig}>{market.symbol}</Text>
        {enough ? (
          <>
            <Text style={[st.dim, { textAlign: 'center' }]}>
              {candles.data.candles.length} real {candles.data.intervalMin} min candles. Tilt right to sprint, left to
              brake, flick up or tap to jump.{bonus > 1 ? ` Streak bonus ×${bonus.toFixed(1)}.` : ''}
            </Text>
            <Attribution style={st.small} suffix={` · as of ${fmtAsOf(candles.data.readAt)}`} />
            <View style={st.row}>
              <Btn label="Start run" onPress={start} />
            </View>
          </>
        ) : (
          <Text style={st.dim}>Not enough candles for a run right now.</Text>
        )}
        <View style={st.row}>
          <Btn label="Back" onPress={goBack} ghost />
        </View>
      </Shell>
    )
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <Pressable style={StyleSheet.absoluteFill} onPressIn={queueJump}>
        <GameCanvas s={run} width={width} height={height} skin={skin} />
      </Pressable>
      <SafeAreaView style={st.hud} pointerEvents="box-none">
        <View style={st.hudRow} pointerEvents="box-none">
          <Text style={st.hudBig} pointerEvents="none">
            {market.symbol}
          </Text>
          <Text style={st.hudText} pointerEvents="none">
            {'♥'.repeat(run.lives) + '♡'.repeat(Math.max(0, LIVES - run.lives))}
          </Text>
          <Text style={st.hudText} pointerEvents="none">
            ● {run.coins}
          </Text>
          <Pressable onPress={goBack} style={st.close} hitSlop={12} accessibilityLabel="Leave run">
            <Text style={st.closeText}>✕</Text>
          </Pressable>
        </View>
        <Text style={st.hudSmall} pointerEvents="none">
          {motion === false
            ? 'No motion sensor: tap to jump'
            : 'Tilt right to sprint, left to brake. Flick up or tap to jump.'}
          {jog && pedo.status === 'on' ? `  ·  Jog: ${pedo.mode}` : ''}
          {bonus > 1 ? `  ·  Streak bonus ×${bonus.toFixed(1)}` : ''}
        </Text>
        <Text style={st.hudSmall} pointerEvents="none">
          Data provided by CoinGecko · {candles.data.intervalMin} min candles · as of {fmtAsOf(candles.data.readAt)}
        </Text>
      </SafeAreaView>
      {done && (
        <View style={st.overlay}>
          <View style={st.card}>
            <Text style={st.cardTitle}>{done.finished ? 'Finish!' : 'Run over'}</Text>
            <Text style={st.score}>{done.score}</Text>
            <Text style={st.dim}>
              {done.candlesRun} candles · {done.coins} coins · {done.seconds}s
              {best != null ? ` · best ${Math.max(best, done.score)}` : ''}
            </Text>
            <Text style={st.line}>
              {market.symbol} moved {fmtPct(done.marketMovePct)} over the candles you ran.
            </Text>
            <Attribution style={st.small} suffix=". Practice only, no money involved." />
            <View style={st.row}>
              <Btn label="Run again" onPress={start} />
              <Btn label="Share" onPress={share} ghost />
            </View>
            <Btn label="Home" onPress={() => router.replace('/')} ghost />
          </View>
        </View>
      )}
    </View>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return <SafeAreaView style={[st.shell]}>{children}</SafeAreaView>
}

const st = StyleSheet.create({
  shell: { flex: 1, backgroundColor: C.ground, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  hud: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    padding: 16,
    gap: 4,
  },
  // Inside the HUD row (not absolute), so it stays below the status bar via the SafeAreaView inset.
  hudText: { color: C.type, fontFamily: MONO, fontSize: 16 },
  close: { marginLeft: 'auto', padding: 4 },
  closeText: { color: C.type, fontSize: 22 },
  hudRow: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  hudBig: { color: C.signal, fontFamily: MONO, fontSize: 22, fontWeight: 'bold' },
  hudSmall: { color: C.muted, fontFamily: MONO, fontSize: 11 },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10,10,10,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: C.surface,
    borderColor: C.line,
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
    gap: 10,
    width: '86%',
  },
  title: { color: C.type, fontSize: 24, fontWeight: 'bold' },
  cardTitle: { color: C.type, fontSize: 22, fontWeight: 'bold' },
  score: { color: C.signal, fontSize: 48, fontWeight: 'bold', fontFamily: MONO },
  line: { color: C.type, fontSize: 15 },
  dim: { color: C.muted, fontSize: 14 },
  small: { color: C.dim, fontSize: 11 },
  err: { color: C.down, fontSize: 15, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10 },
})
