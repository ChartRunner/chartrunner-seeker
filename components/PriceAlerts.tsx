import { useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { C, F, RADIUS, track } from '../constants/theme'
import { dirFor, newAlert, parseTarget, removeAlert, upsertAlert, type PriceAlert } from '../lib/alerts/alerts'
import { fmtPrice } from '../lib/format'
import { allowAlerts } from '../lib/notify'
import { store } from '../lib/store'
import { MARKETS } from '../shared/markets'
import type { PulseItem } from '../shared/types'
import { Btn } from './Btn'

/**
 * Price alerts card on the start screen: one alert per market, above or below a target, kept on this phone.
 * The direction follows from the target and the current price, so an alert never fires the moment it is set.
 */
export function PriceAlerts({
  alerts,
  onChange,
  prices,
}: {
  alerts: PriceAlert[]
  onChange: (a: PriceAlert[]) => void
  prices: Map<string, PulseItem>
}) {
  const [id, setId] = useState<string>(MARKETS[0]!.id)
  const [raw, setRaw] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const market = MARKETS.find((m) => m.id === id)!
  const current = prices.get(id)?.price
  const target = parseTarget(raw)
  const dir = target != null && current != null ? dirFor(target, current) : null

  const save = async (next: PriceAlert[]) => {
    await store.setAlerts(next)
    onChange(next)
  }

  const add = async () => {
    setMsg(null)
    if (target == null) return setMsg('Type a price in USD, for example 0.0085.')
    if (current == null || dir == null) return setMsg('No current price yet. Pull down to refresh, then try again.')
    if (!(await allowAlerts())) return setMsg('Notifications are off for ChartRunner. Allow them in Android settings.')
    await save(upsertAlert(alerts, newAlert(id, market.symbol, dir, target)))
    setRaw('')
    setMsg(`Alert set: ${market.symbol} ${dir} ${fmtPrice(target)}.`)
  }

  return (
    <View style={st.card}>
      <Text style={st.h}>Price alerts</Text>
      <Text style={st.dim}>
        Get a notification when a price reaches your target. Checked with CoinGecko while the app is open and each time
        the widget refreshes (about every 30 minutes). Practice only, nothing is traded.
      </Text>
      <View style={st.chips}>
        {MARKETS.map((m) => (
          <Pressable key={m.id} onPress={() => setId(m.id)} style={[st.chip, m.id === id && st.chipOn]}>
            <Text style={[st.chipText, m.id === id && { color: C.ink }]}>{m.symbol}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={st.small}>
        {market.symbol} now {fmtPrice(current)}
        {dir ? ` · alert when ${dir} ${fmtPrice(target)}` : ''}
      </Text>
      <TextInput
        value={raw}
        onChangeText={setRaw}
        placeholder="Target price in USD"
        placeholderTextColor={C.muted}
        keyboardType="decimal-pad"
        style={st.input}
      />
      <Btn label="Set alert" onPress={() => void add()} />
      {msg && <Text style={st.small}>{msg}</Text>}
      {alerts.map((a) => (
        <View key={a.id} style={st.alert}>
          <Text style={st.line} numberOfLines={1}>
            {a.symbol} {a.dir} {fmtPrice(a.target)}
          </Text>
          <Pressable onPress={() => void save(removeAlert(alerts, a.id))} hitSlop={10}>
            <Text style={st.remove}>REMOVE</Text>
          </Pressable>
        </View>
      ))}
    </View>
  )
}

const st = StyleSheet.create({
  card: {
    backgroundColor: C.ground,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: RADIUS,
    padding: 16,
    gap: 10,
  },
  h: { color: C.muted, fontFamily: F.monoMedium, fontSize: 11, letterSpacing: track(11), textTransform: 'uppercase' },
  dim: { color: C.muted, fontFamily: F.sans, fontSize: 14, lineHeight: 20 },
  small: { color: C.muted, fontFamily: F.mono, fontSize: 11 },
  line: { color: C.type, fontFamily: F.mono, fontSize: 15, flexShrink: 1 },
  chips: { flexDirection: 'row', gap: 8 },
  chip: { borderColor: C.border, borderWidth: 1, borderRadius: RADIUS, paddingHorizontal: 12, paddingVertical: 8 },
  chipOn: { backgroundColor: C.signal, borderColor: C.signal },
  chipText: { color: C.type, fontFamily: F.monoSemi, fontSize: 13, letterSpacing: track(13) },
  input: {
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: RADIUS,
    color: C.type,
    fontFamily: F.mono,
    fontSize: 16,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  alert: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopColor: C.line,
    borderTopWidth: 1,
    paddingTop: 8,
  },
  remove: { color: C.down, fontFamily: F.monoSemi, fontSize: 12, letterSpacing: track(12) },
})
