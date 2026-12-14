/** Sensor readings to game input. Pure, so the mapping is tested without a phone. */

/** Roll (DeviceMotion rotation.gamma, radians) to tilt -1..1, with a dead zone so a resting hand does nothing. */
export function tiltFromGamma(gamma: number | null | undefined, deadZone = 0.08, full = 0.5): number {
  if (gamma == null || !Number.isFinite(gamma)) return 0
  const a = Math.abs(gamma)
  if (a <= deadZone) return 0
  return Math.sign(gamma) * Math.min(1, (a - deadZone) / (full - deadZone))
}

/**
 * Flick detector: an upward jolt of the phone (linear acceleration on the screen's y axis, m/s²)
 * above the threshold triggers one jump, then waits out the cooldown.
 */
export function createFlickDetector(threshold = 7, cooldownMs = 450) {
  let last = -Infinity
  return (accelY: number | null | undefined, nowMs: number): boolean => {
    if (accelY == null || !Number.isFinite(accelY)) return false
    if (accelY >= threshold && nowMs - last >= cooldownMs) {
      last = nowMs
      return true
    }
    return false
  }
}
