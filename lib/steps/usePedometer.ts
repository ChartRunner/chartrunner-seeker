import { Pedometer } from 'expo-sensors'
import { useEffect, useRef, useState } from 'react'
import { boostFromCadence, cadence, stepMode, type StepMode, type StepSample } from './cadence'

export type PedometerStatus = 'off' | 'unavailable' | 'denied' | 'on'

/**
 * Jog mode. Android's step counter only reports while the app is open (expo-sensors Pedometer),
 * so this counts steps during a run, not in the background.
 */
export function usePedometer(enabled: boolean) {
  const [status, setStatus] = useState<PedometerStatus>('off')
  const [steps, setSteps] = useState(0)
  const [mode, setMode] = useState<StepMode>('still')
  const boost = useRef(0)

  useEffect(() => {
    if (!enabled) {
      setStatus('off')
      boost.current = 0
      return
    }
    let cancelled = false
    let sub: { remove: () => void } | undefined
    const samples: StepSample[] = []
    ;(async () => {
      if (!(await Pedometer.isAvailableAsync())) return !cancelled && setStatus('unavailable')
      const perm = await Pedometer.requestPermissionsAsync()
      if (!perm.granted) return !cancelled && setStatus('denied')
      if (cancelled) return
      setStatus('on')
      sub = Pedometer.watchStepCount(({ steps: n }) => {
        samples.push({ steps: n, atMs: Date.now() })
        while (samples.length > 40) samples.shift()
        const spm = cadence(samples)
        boost.current = boostFromCadence(spm)
        setSteps(n)
        setMode(stepMode(spm))
      })
    })()
    return () => {
      cancelled = true
      sub?.remove()
      boost.current = 0
    }
  }, [enabled])

  return { status, steps, mode, boost }
}
