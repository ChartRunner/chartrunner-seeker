import type { Candle } from '../../shared/types'

/**
 * Chart run: the runner runs along the closes of real candles. Steep red candles become holes to jump,
 * strong green candles carry coins. Pure and deterministic: same candles + same inputs = same result.
 */

export const DT = 1 / 60
/** World units per candle. */
export const CANDLE_W = 60
/** Height of the price range in world units. */
export const WORLD_H = 300
/** Candle body width in world units; the rest of CANDLE_W is the gap where the ground ramps to the next body. */
export const BODY_W = 50
const GRAVITY = 900
const JUMP_V = 330
const BASE_SPEED = 140
const MIN_SPEED = 50
const MAX_SPEED = 340
const COIN_LIFT = 55
const COIN_RADIUS = 22
const HOLE_LIP = 12
export const LIVES = 3

export interface Input {
  /** Phone tilt, -1 (left, brake) .. 1 (right, sprint). */
  tilt: number
  /** True on the tick a jump was triggered (flick or tap). */
  jump: boolean
  /** Jog boost 0..1 from the step cadence. */
  boost: number
}

export interface Coin {
  x: number
  y: number
  taken: boolean
}

export interface World {
  candles: Candle[]
  /** Ground height at each candle's centre (world units, 0 = lowest close). */
  heights: number[]
  /** Candle indexes that are holes. */
  holes: Set<number>
  coins: Coin[]
  length: number
  /** Price at height 0 and the price range mapped to WORLD_H, to draw real OHLC behind the track. */
  lo: number
  span: number
}

export interface RunState {
  world: World
  x: number
  y: number
  vy: number
  onGround: boolean
  speed: number
  lives: number
  coins: number
  /** Furthest x reached. */
  best: number
  over: boolean
  /** 'finish' when the runner reached the last candle, 'out' when all lives are gone. */
  end: 'finish' | 'out' | null
  t: number
  /** Ticks left of the blink after losing a life (no hole can take another life meanwhile). */
  shield: number
}

function median(xs: number[]): number {
  if (xs.length === 0) return 0
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)]
}

export function buildWorld(candles: Candle[]): World {
  if (candles.length < 8) throw new Error('need at least 8 candles for a run')
  // The runner stands on the body tops (as in chartrunner-v2); the scale spans every wick so all of it is drawn.
  const lo = Math.min(...candles.map((k) => k.l))
  const hi = Math.max(...candles.map((k) => k.h))
  const span = hi - lo || hi * 0.001 || 1
  const heights = candles.map((k) => ((Math.max(k.o, k.c) - lo) / span) * WORLD_H)

  const moves = candles.map((k) => (k.c - k.o) / k.o)
  const typical = median(moves.map(Math.abs)) || 1e-9
  const holes = new Set<number>()
  const coins: Coin[] = []
  // The first 3 and the last 2 candles stay solid: a fair start and a reachable finish.
  for (let i = 3; i < candles.length - 2; i++) {
    const m = moves[i]
    if (m < 0 && Math.abs(m) >= 2.2 * typical && !holes.has(i - 1)) holes.add(i)
    else if (m > 0 && m >= 1.2 * typical)
      coins.push({ x: i * CANDLE_W + CANDLE_W / 2, y: heights[i] + COIN_LIFT, taken: false })
  }
  return { candles, heights, holes, coins, length: (candles.length - 1) * CANDLE_W, lo, span }
}

/** World height of a price. */
export function priceHeight(w: World, price: number): number {
  return ((price - w.lo) / w.span) * WORLD_H
}

/** Ground height at world x: flat across a candle's body top, a straight ramp across the gap to the next body. */
export function groundAt(w: World, x: number): number {
  const n = w.heights.length
  const i = Math.max(0, Math.min(n - 1, Math.round(x / CANDLE_W)))
  const d = x - i * CANDLE_W
  if (Math.abs(d) <= BODY_W / 2) return w.heights[i]
  const a = d > 0 ? i : i - 1
  const b = a + 1
  if (a < 0 || b >= n) return w.heights[i]
  const f = (x - (a * CANDLE_W + BODY_W / 2)) / (CANDLE_W - BODY_W)
  return w.heights[a] + (w.heights[b] - w.heights[a]) * f
}

export function candleIndexAt(w: World, x: number): number {
  return Math.max(0, Math.min(w.candles.length - 1, Math.round(x / CANDLE_W)))
}

export function isHoleAt(w: World, x: number): boolean {
  return w.holes.has(candleIndexAt(w, x))
}

export function createRun(candles: Candle[]): RunState {
  const world = buildWorld(candles)
  return {
    world,
    x: 0,
    y: world.heights[0],
    vy: 0,
    onGround: true,
    speed: BASE_SPEED,
    lives: LIVES,
    coins: 0,
    best: 0,
    over: false,
    end: null,
    t: 0,
    shield: 0,
  }
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

export function step(s: RunState, input: Input): RunState {
  if (s.over) return s
  const w = s.world
  const tilt = clamp(Number.isFinite(input.tilt) ? input.tilt : 0, -1, 1)
  const boost = clamp(Number.isFinite(input.boost) ? input.boost : 0, 0, 1)

  // Speed eases toward the target set by tilt and jog boost; uphill costs speed, downhill gives some.
  const slope = (groundAt(w, s.x + 1) - groundAt(w, s.x - 1)) / 2
  const target = BASE_SPEED * (1 + 0.7 * tilt) + 90 * boost - 60 * clamp(slope, -1, 1)
  let speed = clamp(s.speed + (target - s.speed) * 4 * DT, MIN_SPEED, MAX_SPEED)

  let { y, vy, onGround, lives, shield } = s
  if (input.jump && onGround) {
    vy = JUMP_V
    onGround = false
  }
  const x = Math.min(w.length, s.x + speed * DT)
  const ground = groundAt(w, x)
  const overHole = isHoleAt(w, x) && shield === 0

  // A hole takes a life when the runner walks into it, or drops below its lip while still over it.
  const fell = overHole && (onGround || y < ground - HOLE_LIP)
  let nx = x
  if (fell) {
    lives -= 1
    const i = candleIndexAt(w, x)
    nx = Math.min(w.length, (i + 1) * CANDLE_W - CANDLE_W / 2 + 1)
    y = groundAt(w, nx)
    vy = 0
    onGround = true
    speed = MIN_SPEED + 40
    shield = 45
  } else {
    if (onGround) {
      y = ground
      vy = 0
    } else {
      vy -= GRAVITY * DT
      y += vy * DT
      if (y <= ground && vy <= 0 && !overHole) {
        y = ground
        vy = 0
        onGround = true
      }
    }
    if (shield > 0) shield -= 1
  }

  let coins = s.coins
  for (const c of w.coins) {
    if (!c.taken && Math.abs(c.x - nx) < COIN_RADIUS && Math.abs(c.y - y) < COIN_RADIUS + 12) {
      c.taken = true
      coins += 1
    }
  }

  const finished = nx >= w.length
  const out = lives <= 0
  return {
    ...s,
    x: nx,
    y,
    vy,
    onGround,
    speed,
    lives,
    coins,
    best: Math.max(s.best, nx),
    shield,
    t: s.t + DT,
    over: finished || out,
    end: finished ? 'finish' : out ? 'out' : null,
  }
}

export interface RunResult {
  score: number
  candlesRun: number
  coins: number
  finished: boolean
  seconds: number
  /** Real market move over the candles run, in percent (first open to last close passed). */
  marketMovePct: number
}

export function result(s: RunState): RunResult {
  const w = s.world
  const passed = candleIndexAt(w, s.best)
  const first = w.candles[0].o
  const last = w.candles[passed].c
  const candlesRun = passed + 1
  return {
    score: candlesRun * 10 + s.coins * 25 + (s.end === 'finish' ? 200 : 0),
    candlesRun,
    coins: s.coins,
    finished: s.end === 'finish',
    seconds: Math.round(s.t * 10) / 10,
    marketMovePct: ((last - first) / first) * 100,
  }
}
