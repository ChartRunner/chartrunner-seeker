/**
 * Jog mode: step cadence (steps per minute) from the pedometer's running count.
 * Walking is roughly 90-120 spm, jogging 140+. Boost 0 below `walk`, 1 at `jog` and above.
 */
export interface StepSample {
  steps: number
  atMs: number
}

export function cadence(samples: StepSample[], windowMs = 10_000): number {
  if (samples.length < 2) return 0
  const last = samples[samples.length - 1]
  const first = samples.find((s) => last.atMs - s.atMs <= windowMs) ?? samples[0]
  const dt = last.atMs - first.atMs
  if (dt <= 0) return 0
  return ((last.steps - first.steps) / dt) * 60_000
}

export function boostFromCadence(spm: number, walk = 100, jog = 150): number {
  if (!Number.isFinite(spm) || spm <= walk) return 0
  return Math.min(1, (spm - walk) / (jog - walk))
}

export type StepMode = 'still' | 'walk' | 'jog'
export function stepMode(spm: number): StepMode {
  if (spm >= 140) return 'jog'
  if (spm >= 60) return 'walk'
  return 'still'
}
