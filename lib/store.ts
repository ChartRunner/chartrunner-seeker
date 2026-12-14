import AsyncStorage from '@react-native-async-storage/async-storage'
import { EMPTY_STREAK, type Streak } from './streak/streak'
import type { PulseResponse } from '../shared/types'
import type { PriceAlert } from './alerts/alerts'

/** Local, per-device state. Nothing here is money or a balance. */
const K = {
  streak: 'cr.streak.v1',
  skin: 'cr.skin.v1',
  best: 'cr.best.v1',
  pulse: 'cr.pulse.v1',
  jog: 'cr.jog.v1',
  remind: 'cr.remind.v1',
  alerts: 'cr.alerts.v1',
}

async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
const write = (key: string, v: unknown) => AsyncStorage.setItem(key, JSON.stringify(v))

export type SkinId = 'runner' | 'genesis'
export interface SkinState {
  selected: SkinId
  /** Set once the server confirmed a Seeker Genesis Token for the connected wallet. */
  genesis: { mint: string; wallet: string; at: number } | null
}

export const store = {
  streak: () => read<Streak>(K.streak, EMPTY_STREAK),
  setStreak: (s: Streak) => write(K.streak, s),
  skin: () => read<SkinState>(K.skin, { selected: 'runner', genesis: null }),
  setSkin: (s: SkinState) => write(K.skin, s),
  best: () => read<Record<string, number>>(K.best, {}),
  setBest: (b: Record<string, number>) => write(K.best, b),
  /** Last pulse the app or the widget read, so the widget can draw it without waiting for the network. */
  pulse: () => read<PulseResponse | null>(K.pulse, null),
  setPulse: (p: PulseResponse) => write(K.pulse, p),
  jog: () => read<boolean>(K.jog, false),
  setJog: (on: boolean) => write(K.jog, on),
  remind: () => read<boolean>(K.remind, false),
  setRemind: (on: boolean) => write(K.remind, on),
  /** Price alerts waiting to fire (lib/alerts). */
  alerts: () => read<PriceAlert[]>(K.alerts, []),
  setAlerts: (a: PriceAlert[]) => write(K.alerts, a),
}
