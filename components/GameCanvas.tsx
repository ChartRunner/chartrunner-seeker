import { Canvas, Circle, Group, Line, Path, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia'
import { useMemo } from 'react'
import { C } from '../constants/theme'
import { CANDLE_W, WORLD_H, groundAt, priceHeight, type RunState } from '../lib/game/sim'
import type { SkinId } from '../lib/store'

const VISIBLE_CANDLES = 6
const RUNNER_AT = 0.3

/** Draws one frame of a run: real candles behind, the close line as ground, holes, coins and the runner. */
export function GameCanvas({ s, width, height, skin }: { s: RunState; width: number; height: number; skin: SkinId }) {
  const w = s.world
  const k = width / (CANDLE_W * VISIBLE_CANDLES)
  const camX = s.x - (width * RUNNER_AT) / k
  const top = height * 0.18
  const band = height * 0.55
  const sx = (x: number) => (x - camX) * k
  const sy = (h: number) => top + (1 - h / WORLD_H) * band

  const first = Math.max(0, Math.floor(camX / CANDLE_W) - 1)
  const last = Math.min(w.candles.length - 1, Math.ceil((camX + width / k) / CANDLE_W) + 1)

  const { ground, fill } = useMemo(() => {
    const line = Skia.PathBuilder.Make()
    const area = Skia.PathBuilder.Make()
    let open = false
    let segStart = 0
    const close = (xEnd: number) => {
      area.lineTo(sx(xEnd), height)
      area.lineTo(sx(segStart), height)
      area.close()
    }
    for (let i = first; i <= last; i++) {
      const hole = w.holes.has(i)
      const x0 = (i - 0.5) * CANDLE_W
      const x1 = (i + 0.5) * CANDLE_W
      if (hole) {
        if (open) close(x0)
        open = false
        continue
      }
      for (const x of [x0, i * CANDLE_W, x1]) {
        const cx = Math.max(0, Math.min(w.length, x))
        const p = vec(sx(cx), sy(groundAt(w, cx)))
        if (!open) {
          line.moveTo(p.x, p.y)
          area.moveTo(p.x, p.y)
          segStart = cx
          open = true
        } else {
          line.lineTo(p.x, p.y)
          area.lineTo(p.x, p.y)
        }
      }
    }
    if (open) close(Math.min(w.length, (last + 0.5) * CANDLE_W))
    return { ground: line.build(), fill: area.build() }
    // camX changes every frame; first/last follow it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camX, width, height, w])

  const rx = sx(s.x)
  const ry = sy(s.y)
  const blink = s.shield > 0 && Math.floor(s.shield / 5) % 2 === 0
  const body = skin === 'genesis' ? C.genesis : C.signal
  const accent = skin === 'genesis' ? C.genesis2 : C.ground

  return (
    <Canvas style={{ width, height }}>
      <Rect x={0} y={0} width={width} height={height} color={C.ground} />
      {/* Real OHLC behind the track, dimmed. */}
      {w.candles.slice(first, last + 1).map((c, j) => {
        const i = first + j
        const x = sx(i * CANDLE_W)
        const up = c.c >= c.o
        const yo = sy(priceHeight(w, c.o))
        const yc = sy(priceHeight(w, c.c))
        return (
          <Group key={i} opacity={0.28}>
            <Line
              p1={vec(x, sy(priceHeight(w, c.h)))}
              p2={vec(x, sy(priceHeight(w, c.l)))}
              color={up ? C.up : C.down}
              strokeWidth={1.5}
            />
            <Rect
              x={x - CANDLE_W * k * 0.25}
              y={Math.min(yo, yc)}
              width={CANDLE_W * k * 0.5}
              height={Math.max(2, Math.abs(yc - yo))}
              color={up ? C.up : C.down}
            />
          </Group>
        )
      })}
      <Path path={fill} color={C.surface} />
      <Path path={ground} color={C.type} style="stroke" strokeWidth={3} strokeJoin="round" />
      {w.coins.map((c, i) =>
        c.taken || c.x < camX - CANDLE_W || c.x > camX + width / k + CANDLE_W ? null : (
          <Circle key={i} cx={sx(c.x)} cy={sy(c.y)} r={9} color={C.coin} />
        ),
      )}
      {!blink && (
        <Group>
          <RoundedRect x={rx - 9} y={ry - 30} width={18} height={24} r={6} color={body} />
          <Circle cx={rx} cy={ry - 38} r={8} color={body} />
          <Rect x={rx + 1} y={ry - 41} width={6} height={3} color={accent} />
          <Line p1={vec(rx - 5, ry - 6)} p2={vec(rx - 7, ry)} color={body} strokeWidth={4} />
          <Line p1={vec(rx + 5, ry - 6)} p2={vec(rx + 7, ry)} color={body} strokeWidth={4} />
        </Group>
      )}
    </Canvas>
  )
}
