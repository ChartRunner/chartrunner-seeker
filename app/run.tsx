import { useQuery } from '@tanstack/react-query'
import { router, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Pressable, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Attribution } from '../components/Attribution'
import { Btn } from '../components/Btn'
import { GameCanvas } from '../components/GameCanvas'
import { C, F, RADIUS, track } from '../constants/theme'
import { api } from '../lib/api/client'
import { fmtAsOf, fmtPct } from '../lib/format'
import { CANDLE_W, DT, LIVES, createRun, result, step, type RunResult, type RunState } from '../lib/game/sim'
import { useMotionInput } from '../lib/game/useMotionInput'
import { usePedometer } from '../lib/steps/usePedometer'
import { recordWidgetRun, streakAlive, streakBonus } from '../lib/streak/streak'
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
    } else {
      // Widget taps now open the original ChartRunner and count the streak there; practice runs keep the bonus.
      store.streak().then((s) => setBonus(streakAlive(s, new Date()) ? streakBonus(s.days) : 1))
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
        <Text style={st.hudBigStart}>{market.symbol}</Text>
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
        <View style={st.progress} pointerEvents="none">
          <View
            style={[st.progressFill, { width: `${Math.round(Math.min(1, run.x / run.world.length) * 1000) / 10}%` }]}
          />
        </View>
        <View style={st.hudRow} pointerEvents="box-none">
          <Text style={st.hudBig} pointerEvents="none">
            {market.symbol}
          </Text>
          <Text style={st.key} pointerEvents="none">
            LIVES
          </Text>
          <View style={st.lives} pointerEvents="none">
            {Array.from({ length: LIVES }, (_, i) => (
              <View key={i} style={i < run.lives ? st.lifeOn : st.lifeOff} />
            ))}
          </View>
          <Text style={st.key} pointerEvents="none">
            COINS <Text style={st.val}>{run.coins}</Text>
          </Text>
          <Text style={st.key} pointerEvents="none">
            CANDLE{' '}
            <Text style={st.val}>
              {Math.min(run.world.candles.length, Math.round(run.x / CANDLE_W) + 1)}/{run.world.candles.length}
            </Text>
          </Text>
          <Pressable onPress={goBack} style={st.close} hitSlop={12} accessibilityLabel="Leave run">
            <Text style={st.closeText}>✕</Text>
          </Pressable>
        </View>
        <Text style={st.hudSmall} pointerEvents="none">
          {motion === false ? 'NO MOTION SENSOR · TAP TO JUMP' : 'TILT → SPRINT · TILT ← BRAKE · TAP TO JUMP'}
          {jog && pedo.status === 'on' ? ` · JOG: ${pedo.mode.toUpperCase()}` : ''}
          {bonus > 1 ? ` · STREAK ×${bonus.toFixed(1)}` : ''}
        </Text>
      </SafeAreaView>
      <SafeAreaView edges={['bottom']} style={st.foot} pointerEvents="none">
        <Text style={st.attr}>
          Data provided by CoinGecko · {candles.data.intervalMin} min candles · as of {fmtAsOf(candles.data.readAt)}
        </Text>
      </SafeAreaView>
      {done && (
        <View style={st.overlay}>
          <View style={st.card}>
            <Text style={st.key}>{done.finished ? 'FINISH' : 'RUN OVER'}</Text>
            <Text style={st.score}>{done.score}</Text>
            <Text style={st.key}>
              CANDLES <Text style={st.val}>{done.candlesRun}</Text>
              {'   '}COINS <Text style={st.val}>{done.coins}</Text>
              {'   '}TIME <Text style={st.val}>{done.seconds}S</Text>
              {best != null ? (
                <>
                  {'   '}BEST <Text style={st.val}>{Math.max(best, done.score)}</Text>
                </>
              ) : null}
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
    paddingHorizontal: 16,
    gap: 6,
  },
  // Run progress as in v2 (drawProgress): Border track, Signal fill, 3 px, right under the status bar.
  progress: { height: 3, backgroundColor: C.border, marginHorizontal: -16, marginBottom: 10 },
  progressFill: { height: 3, backgroundColor: C.signal },
  hudRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  hudBig: { color: C.signal, fontFamily: F.monoSemi, fontSize: 20, marginRight: 6 },
  key: { color: C.muted, fontFamily: F.monoMedium, fontSize: 11, letterSpacing: track(11) },
  val: { color: C.type, fontFamily: F.monoMedium },
  lives: { flexDirection: 'row', gap: 4, marginLeft: -4, marginRight: 4 },
  lifeOn: { width: 9, height: 9, backgroundColor: C.signal },
  lifeOff: { width: 9, height: 9, borderWidth: 1, borderColor: C.border },
  close: {
    marginLeft: 'auto',
    width: 32,
    height: 32,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: C.type, fontSize: 16 },
  hudSmall: { color: C.muted, fontFamily: F.monoMedium, fontSize: 10, letterSpacing: track(10) },
  foot: { position: 'absolute', left: 16, right: 16, bottom: 12 },
  attr: { color: C.muted, fontFamily: F.mono, fontSize: 10 },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10,10,10,0.86)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: C.ground,
    borderColor: C.border,
    borderWidth: 1,
    borderTopColor: C.signal,
    borderTopWidth: 3,
    borderRadius: RADIUS,
    padding: 22,
    gap: 12,
    width: '86%',
  },
  hudBigStart: { color: C.signal, fontFamily: F.monoSemi, fontSize: 28 },
  score: { color: C.signal, fontSize: 52, fontFamily: F.monoSemi },
  line: { color: C.type, fontFamily: F.sans, fontSize: 15 },
  dim: { color: C.muted, fontFamily: F.sans, fontSize: 14, lineHeight: 20 },
  small: { color: C.muted, fontFamily: F.mono, fontSize: 11 },
  err: { color: C.down, fontFamily: F.sans, fontSize: 15, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10 },
})
