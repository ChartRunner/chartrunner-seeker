import { DeviceMotion } from 'expo-sensors'
import { useEffect, useRef, useState } from 'react'
import { createFlickDetector, tiltFromGamma } from './controls'

/**
 * Phone motion as game input: roll steers the speed, an upward flick jumps.
 * The latest values live in a ref so the game loop reads them without re-rendering.
 */
export function useMotionInput(active: boolean) {
  const ref = useRef({ tilt: 0, jumpQueued: false })
  const [available, setAvailable] = useState<boolean | null>(null)

  useEffect(() => {
    if (!active) return
    let cancelled = false
    let sub: { remove: () => void } | undefined
    const flick = createFlickDetector()
    DeviceMotion.isAvailableAsync().then((ok) => {
      if (cancelled) return
      setAvailable(ok)
      if (!ok) return
      DeviceMotion.setUpdateInterval(16)
      sub = DeviceMotion.addListener((m) => {
        ref.current.tilt = tiltFromGamma(m.rotation?.gamma)
        if (flick(m.acceleration?.y, Date.now())) ref.current.jumpQueued = true
      })
    })
    return () => {
      cancelled = true
      sub?.remove()
      ref.current.tilt = 0
    }
  }, [active])

  /** Touch fallback (emulator, no sensor): queue one jump. */
  const queueJump = () => {
    ref.current.jumpQueued = true
  }
  return { input: ref, available, queueJump }
}
