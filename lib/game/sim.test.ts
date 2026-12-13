import { describe, expect, it } from 'vitest'
import type { Candle } from '../../shared/types'
import {
  BODY_W,
  CANDLE_W,
  DT,
  buildWorld,
  createRun,
  groundAt,
  isHoleAt,
  result,
  step,
  type Input,
  type RunState,
} from './sim'

function candles(moves: number[], start = 100): Candle[] {
  let p = start
  return moves.map((m, i) => {
    const o = p
    const c = p * (1 + m)
    p = c
    return { t: i * 1_800_000, o, h: Math.max(o, c) * 1.001, l: Math.min(o, c) * 0.999, c }
  })
}

const flat = (n: number) => candles(Array.from({ length: n }, (_, i) => (i % 2 ? 0.001 : -0.001)))
const idle: Input = { tilt: 0, jump: false, boost: 0 }

function runUntilOver(s: RunState, input: (s: RunState) => Input, maxTicks = 60 * 600): RunState {
  for (let i = 0; i < maxTicks && !s.over; i++) s = step(s, input(s))
  return s
}

describe('buildWorld', () => {
  it('refuses fewer than 8 candles', () => {
    expect(() => buildWorld(flat(5))).toThrow()
  })
  it('marks a steep red candle as a hole and a strong green candle as a coin', () => {
    const k = candles([0.001, -0.001, 0.001, -0.001, -0.05, 0.001, 0.03, -0.001, 0.001, -0.001])
    const w = buildWorld(k)
    expect(w.holes.has(4)).toBe(true)
    expect(w.coins.some((c) => Math.round((c.x - CANDLE_W / 2) / CANDLE_W) === 6)).toBe(true)
  })
  it('keeps the first three and last two candles solid', () => {
    const w = buildWorld(candles([-0.1, -0.1, -0.1, 0.001, 0.001, -0.001, 0.001, -0.001, -0.1, -0.1]))
    for (const i of [0, 1, 2, 8, 9]) expect(w.holes.has(i)).toBe(false)
  })
  it('keeps the ground flat on a body top and ramps across the gap', () => {
    const w = buildWorld(flat(10))
    expect(groundAt(w, CANDLE_W)).toBe(w.heights[1])
    expect(groundAt(w, CANDLE_W + BODY_W / 2)).toBe(w.heights[1])
    expect(groundAt(w, CANDLE_W * 1.5)).toBeCloseTo((w.heights[1] + w.heights[2]) / 2)
  })
  it('puts the ground on the body top, not the close', () => {
    const w = buildWorld(flat(10))
    const k = w.candles[2]
    expect(w.heights[2]).toBeCloseTo(((Math.max(k.o, k.c) - w.lo) / w.span) * 300)
  })
})

describe('step', () => {
  it('finishes a flat chart without input', () => {
    const end = runUntilOver(createRun(flat(12)), () => idle)
    expect(end.end).toBe('finish')
    expect(result(end).finished).toBe(true)
  })
  it('is deterministic', () => {
    const k = candles([0.001, -0.002, 0.004, -0.03, 0.01, 0.02, -0.04, 0.001, 0.003, -0.001, 0.002, 0.001])
    const bot = (s: RunState): Input => ({ tilt: 0.3, jump: isHoleAt(s.world, s.x + 40), boost: 0 })
    expect(result(runUntilOver(createRun(k), bot))).toEqual(result(runUntilOver(createRun(k), bot)))
  })
  it('tilting right is faster than tilting left', () => {
    let fast = createRun(flat(30))
    let slow = createRun(flat(30))
    for (let i = 0; i < 120; i++) {
      fast = step(fast, { tilt: 1, jump: false, boost: 0 })
      slow = step(slow, { tilt: -1, jump: false, boost: 0 })
    }
    expect(fast.x).toBeGreaterThan(slow.x * 1.5)
  })
  it('jog boost speeds the runner up', () => {
    let a = createRun(flat(30))
    let b = createRun(flat(30))
    for (let i = 0; i < 120; i++) {
      a = step(a, idle)
      b = step(b, { tilt: 0, jump: false, boost: 1 })
    }
    expect(b.x).toBeGreaterThan(a.x)
  })
  it('loses a life in a hole and survives it with a jump', () => {
    const k = candles([0.001, -0.001, 0.001, -0.001, 0.001, -0.08, 0.001, -0.001, 0.001, -0.001, 0.001, -0.001])
    const fell = runUntilOver(createRun(k), () => idle)
    expect(fell.lives).toBeLessThan(3)
    const jumper = runUntilOver(createRun(k), (s) => ({ tilt: 0, jump: isHoleAt(s.world, s.x + 45), boost: 0 }))
    expect(jumper.lives).toBe(3)
    expect(jumper.end).toBe('finish')
  })
  it('ends with out when all lives are gone', () => {
    const moves = [0.001, -0.001, 0.001]
    for (let i = 0; i < 12; i++) moves.push(-0.08, 0.001)
    moves.push(0.001, 0.001)
    const end = runUntilOver(createRun(candles(moves)), () => idle)
    expect(end.end).toBe('out')
    expect(end.lives).toBe(0)
  })
  it('ignores NaN input', () => {
    const s = step(createRun(flat(10)), { tilt: NaN, jump: false, boost: NaN })
    expect(Number.isFinite(s.x)).toBe(true)
  })
  it('advances time by DT per tick', () => {
    expect(step(createRun(flat(10)), idle).t).toBeCloseTo(DT)
  })
})

describe('result', () => {
  it('reports the real market move over the candles run', () => {
    const k = candles(Array.from({ length: 10 }, () => 0.01))
    const r = result(runUntilOver(createRun(k), () => idle))
    expect(r.marketMovePct).toBeCloseTo((Math.pow(1.01, 10) - 1) * 100, 5)
  })
})
