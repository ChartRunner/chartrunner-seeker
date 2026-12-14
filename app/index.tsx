import { useQuery } from '@tanstack/react-query'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Attribution } from '../components/Attribution'
import { Btn } from '../components/Btn'
import { useSeekerWallet } from '../components/seeker-wallet-provider'
import { Sparkline } from '../components/Sparkline'
import { C, F, RADIUS, track } from '../constants/theme'
import { api } from '../lib/api/client'
import { fmtAsOf, fmtPct, fmtPrice } from '../lib/format'
import { claimGenesis } from '../lib/genesis'
import { openOriginal } from '../lib/original'
import { disableDailyReminder, enableDailyReminder } from '../lib/notify'
import { EMPTY_STREAK, streakAlive, streakBonus, type Streak } from '../lib/streak/streak'
import { store, type SkinState } from '../lib/store'
import { refreshWidget } from '../widgets/update'
import { PriceAlerts } from '../components/PriceAlerts'
import { RunnerBadge } from '../components/RunnerBadge'
import type { PriceAlert } from '../lib/alerts/alerts'
import { runAlerts } from '../lib/alerts/run'
import { MARKETS } from '../shared/markets'

export default function Home() {
  const pulse = useQuery({
    queryKey: ['pulse'],
    queryFn: async () => {
      const p = await api.pulse()
      await store.setPulse(p)
      runAlerts(p)
        .then(async (hits) => {
          if (hits.length) setAlerts(await store.alerts())
        })
        .catch(() => undefined)
      refreshWidget().catch(() => undefined)
      return p
    },
    refetchInterval: 60_000,
  })
  const wallet = useSeekerWallet()
  const [skin, setSkin] = useState<SkinState>({ selected: 'runner', genesis: null })
  const [streak, setStreak] = useState<Streak>(EMPTY_STREAK)
  const [best, setBest] = useState<Record<string, number>>({})
  const [jog, setJog] = useState(false)
  const [remind, setRemind] = useState(false)
  const [alerts, setAlerts] = useState<PriceAlert[]>([])
  const [genesisMsg, setGenesisMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useFocusEffect(
    useCallback(() => {
      store.skin().then(setSkin)
      store.streak().then(setStreak)
      store.best().then(setBest)
      store.jog().then(setJog)
      store.remind().then(setRemind)
      store.alerts().then(setAlerts)
    }, []),
  )

  // Warm the Genesis function on app start so the first check after a deploy stays inside the time limit.
  useEffect(() => api.warmGenesis(), [])

  const checkGenesis = async () => {
    setBusy(true)
    setGenesisMsg(null)
    api.warmGenesis() // runs while the wallet connects and signs
    try {
      const account = wallet.account ?? (await wallet.connect())
      const r = await claimGenesis(account.address, (m) => wallet.signMessages(m, account.address))
      if (!r.eligible) setGenesisMsg('No Seeker Genesis Token in this wallet.')
      else if (r.claim === 'other_wallet')
        setGenesisMsg('This Genesis Token already unlocked the skin for another wallet.')
      else {
        const next: SkinState = {
          selected: 'genesis',
          genesis: { mint: r.mint!, wallet: account.address, at: Date.now() },
        }
        await store.setSkin(next)
        setSkin(next)
        refreshWidget().catch(() => undefined)
        setGenesisMsg(
          r.claim === 'not_recorded'
            ? 'Genesis skin unlocked on this phone (server claim list not set up yet).'
            : 'Genesis skin unlocked.',
        )
      }
    } catch (e) {
      setGenesisMsg((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const toggleSkin = async () => {
    if (!skin.genesis) return
    const next: SkinState = { ...skin, selected: skin.selected === 'genesis' ? 'runner' : 'genesis' }
    await store.setSkin(next)
    setSkin(next)
    refreshWidget().catch(() => undefined)
  }

  const toggleRemind = async (on: boolean) => {
    const ok = on ? await enableDailyReminder() : (await disableDailyReminder(), false)
    await store.setRemind(ok)
    setRemind(ok)
  }

  const alive = streakAlive(streak, new Date())
  const byId = new Map(pulse.data?.items.map((i) => [i.id, i]))

  return (
    <SafeAreaView style={st.screen}>
      <ScrollView
        contentContainerStyle={st.content}
        refreshControl={<RefreshControl refreshing={pulse.isFetching} onRefresh={() => void pulse.refetch()} />}
      >
        <View style={st.brandRow}>
          <RunnerBadge cell={2.5} />
          <Text style={st.brand}>CHARTRUNNER</Text>
        </View>
        <Text style={st.title}>Run the real market.</Text>
        <Text style={st.dim}>Charts, practice trades, cups and rooms in the full ChartRunner app.</Text>
        <Btn label="Run ›" onPress={() => void openOriginal()} />

        <Text style={st.h}>Offline practice</Text>
        <Text style={st.dim}>Tilt your Seeker to jump live CoinGecko candles. Practice only, no money involved.</Text>

        <View style={st.card}>
          <Text style={st.h}>Markets</Text>
          {pulse.isError && <Text style={st.err}>Market data unavailable: {(pulse.error as Error).message}</Text>}
          {MARKETS.map((m) => {
            const p = byId.get(m.id)
            return (
              <Pressable
                key={m.id}
                style={st.market}
                onPress={() => router.push({ pathname: '/run', params: { id: m.id } })}
              >
                <View style={{ width: 70 }}>
                  <Text style={st.sym}>{m.symbol}</Text>
                  <Text style={st.small}>{best[m.id] ? `best ${best[m.id]}` : m.name}</Text>
                </View>
                <Sparkline values={p?.spark ?? []} width={64} height={28} />
                <View style={{ alignItems: 'flex-end', flex: 1, minWidth: 0 }}>
                  <Text style={st.price} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                    {fmtPrice(p?.price)}
                  </Text>
                  <Text style={[st.small, { color: (p?.change24h ?? 0) >= 0 ? C.up : C.down }]}>
                    {fmtPct(p?.change24h)} 24h
                  </Text>
                </View>
                <Text style={st.run} numberOfLines={1}>
                  PRACTICE ›
                </Text>
              </Pressable>
            )
          })}
          <Attribution style={st.small} suffix={pulse.data ? ` · as of ${fmtAsOf(pulse.data.readAt)}` : ''} />
        </View>

        <PriceAlerts alerts={alerts} onChange={setAlerts} prices={byId} />

        <View style={st.card}>
          <Text style={st.h}>Widget streak</Text>
          <Text style={st.big}>
            {alive ? streak.days : 0} day{(alive ? streak.days : 0) === 1 ? '' : 's'}
          </Text>
          <Text style={st.dim}>
            Add a ChartRunner widget (Pulse, Streak or the 1 × 1 Runner) to your home screen and tap Run once a day.
            Each day in a row adds +10 % to your practice score, up to +50 %.
            {alive && streak.days > 0 ? ` Current bonus ×${streakBonus(streak.days).toFixed(1)}.` : ''}
            {` Best: ${streak.best}.`}
          </Text>
          <Row label="Daily reminder at 18:00" value={remind} onChange={toggleRemind} />
        </View>

        <View style={st.card}>
          <View style={st.brandRow}>
            <RunnerBadge cell={2.5} color={C.genesis2} ring={C.genesis} />
            <Text style={st.h}>Seeker Genesis skin</Text>
          </View>
          <Text style={st.dim}>
            Holders of a Seeker Genesis Token unlock the Genesis runner. You sign one message to prove the wallet is
            yours. It moves no funds and sends no transaction.
          </Text>
          {skin.genesis ? (
            <>
              <Text style={[st.line, { color: C.genesis }]}>
                Unlocked · token {skin.genesis.mint.slice(0, 4)}…{skin.genesis.mint.slice(-4)}
              </Text>
              <Btn
                label={skin.selected === 'genesis' ? 'Use classic runner' : 'Use Genesis runner'}
                onPress={toggleSkin}
                ghost
              />
            </>
          ) : (
            <Btn
              label={busy ? 'Checking…' : wallet.account ? 'Verify Genesis Token' : 'Connect wallet and verify'}
              onPress={checkGenesis}
              disabled={busy}
            />
          )}
          {genesisMsg && <Text style={st.small}>{genesisMsg}</Text>}
          {wallet.account && (
            <Text style={st.small}>
              Wallet {wallet.account.address.slice(0, 4)}…{wallet.account.address.slice(-4)}
            </Text>
          )}
        </View>

        <View style={st.card}>
          <Text style={st.h}>Jog mode</Text>
          <Text style={st.dim}>Your step cadence speeds up the runner. Counts only while the app is open.</Text>
          <Row
            label="Use step counter"
            value={jog}
            onChange={async (on) => {
              await store.setJog(on)
              setJog(on)
            }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function Row({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={st.row}>
      <Text style={st.line}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: C.signal, false: C.border }}
        thumbColor={C.type}
      />
    </View>
  )
}

const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.ground },
  content: { padding: 16, gap: 14 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brand: { color: C.signal, fontFamily: F.monoSemi, fontSize: 13, letterSpacing: track(13) * 3 },
  title: { color: C.type, fontFamily: F.sansSemi, fontSize: 28 },
  card: {
    backgroundColor: C.ground,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: RADIUS,
    padding: 16,
    gap: 10,
  },
  h: { color: C.muted, fontFamily: F.monoMedium, fontSize: 11, letterSpacing: track(11), textTransform: 'uppercase' },
  big: { color: C.signal, fontSize: 32, fontFamily: F.monoSemi },
  market: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomColor: C.line,
    borderBottomWidth: 1,
  },
  sym: { color: C.type, fontFamily: F.monoSemi, fontSize: 16 },
  price: { color: C.type, fontFamily: F.mono, fontSize: 15 },
  run: { color: C.signal, fontFamily: F.monoSemi, letterSpacing: track(14), marginLeft: 6 },
  line: { color: C.type, fontFamily: F.sans, fontSize: 15 },
  dim: { color: C.muted, fontFamily: F.sans, fontSize: 14, lineHeight: 20 },
  small: { color: C.muted, fontFamily: F.mono, fontSize: 11 },
  err: { color: C.down, fontFamily: F.sans, fontSize: 13 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
})
