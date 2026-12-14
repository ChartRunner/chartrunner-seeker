import { Canvas, DashPathEffect, Group, Line, Path, Rect, Skia, Text, useFont, vec } from '@shopify/react-native-skia'
import { useMemo } from 'react'
import { C } from '../constants/theme'
import { BODY_W, CANDLE_W, WORLD_H, priceHeight, type RunState } from '../lib/game/sim'
import type { SkinId } from '../lib/store'

// Look and sizes follow chartrunner-v2 packages/game/src/render.ts (brand guide 07 · 17/18), scaled for a phone.
const VISIBLE_CANDLES = 9
const RUNNER_AT = 0.3
const BAND_TOP = 0.26
const BAND_H = 0.52
const BADGE_R = 15
const TILE = 24

/** The runner mark, 7 × 5 pixels (v2 render.ts MARK). */
const MARK = ['..XXX..', '.XXXXX.', 'XX.X.XX', 'XXXXXXX', '.X...X.'] as const

const fmtTag = (p: number) => (p >= 1000 ? p.toFixed(0) : p >= 1 ? p.toFixed(2) : p.toPrecision(4))

/** Draws one frame of a run: dash texture, grid, the real candles (the runner stands on the body tops), pits, coins, runner. */
export function GameCanvas({ s, width, height, skin }: { s: RunState; width: number; height: number; skin: SkinId }) {
  const w = s.world
  const font = useFont(require('../assets/fonts/GeistMono-SemiBold.ttf'), 11)
  const axisFont = useFont(require('../assets/fonts/GeistMono-Regular.ttf'), 10)
  const k = width / (CANDLE_W * VISIBLE_CANDLES)
  const camX = s.x - (width * RUNNER_AT) / k
  const top = height * BAND_TOP
  const band = height * BAND_H
  const sx = (x: number) => (x - camX) * k
  const sy = (h: number) => top + (1 - h / WORLD_H) * band
  const py = (p: number) => sy(priceHeight(w, p))

  // Static per screen size: the 24 px dash texture and the four grid lines.
  const { texture, grid } = useMemo(() => {
    const t = Skia.PathBuilder.Make()
    for (let y = 0; y < height; y += TILE)
      for (let x = 0; x < width; x += TILE) {
        t.moveTo(x + 0.37 * TILE, y + 0.27 * TILE)
        t.lineTo(x + 0.63 * TILE, y + 0.73 * TILE)
      }
    const g = Skia.PathBuilder.Make()
    for (let i = 0; i <= 4; i++) {
      const y = Math.round(top + (i / 4) * band) + 0.5
      g.moveTo(0, y)
      g.lineTo(width, y)
    }
    return { texture: t.build(), grid: g.build() }
  }, [width, height, top, band])

  const first = Math.max(0, Math.floor(camX / CANDLE_W) - 1)
  const last = Math.min(w.candles.length - 1, Math.ceil((camX + width / k) / CANDLE_W) + 1)

  const rx = sx(s.x)
  const ry = sy(s.y)
  const blink = s.shield > 0 && Math.floor(s.shield / 5) % 2 === 0
  // Genesis runner as in v2 (packages/game/src/skins.ts GENESIS_SKIN): violet ring, cyan mark and price line.
  const color = skin === 'genesis' ? C.genesis2 : C.signal
  const ring = skin === 'genesis' ? C.genesis : color
  const cy = ry - BADGE_R - 1
  const unit = (BADGE_R * 2 * 0.56) / 7

  // Price at the runner's feet (world height back to price), shown as v2's dashed line with a tag on the right.
  const feetPrice = w.lo + (s.y / WORLD_H) * w.span
  const tag = fmtTag(feetPrice)
  const tagW = font ? font.measureText(tag).width + 12 : 0

  return (
    <Canvas style={{ width, height }}>
      <Rect x={0} y={0} width={width} height={height} color={C.ground} />
      <Path path={texture} color={C.texture} style="stroke" strokeWidth={1.3} />
      <Path path={grid} color={C.grid} style="stroke" strokeWidth={1} />
      {axisFont &&
        [0, 1, 2, 3, 4].map((i) => (
          <Text
            key={i}
            x={8}
            y={top + (i / 4) * band - 4}
            text={fmtTag(w.lo + w.span * (1 - i / 4))}
            font={axisFont}
            color={C.muted}
          />
        ))}
      {w.candles.slice(first, last + 1).map((c, j) => {
        const i = first + j
        const x = sx(i * CANDLE_W)
        const bw = BODY_W * k
        const yTop = py(Math.max(c.o, c.c))
        const bh = Math.max(1.5, Math.abs(py(c.o) - py(c.c)))
        if (w.holes.has(i)) {
          // A pit, as v2's HARDCORE pits: Down-red column, dashed edges, the candle only as an outline.
          const x1 = sx((i - 0.5) * CANDLE_W)
          const x2 = sx((i + 0.5) * CANDLE_W)
          return (
            <Group key={i}>
              <Rect x={x1} y={0} width={x2 - x1} height={height} color="rgba(255,91,79,0.14)" />
              <Line p1={vec(x1, 0)} p2={vec(x1, height)} color={C.down} strokeWidth={1}>
                <DashPathEffect intervals={[4, 4]} />
              </Line>
              <Line p1={vec(x2, 0)} p2={vec(x2, height)} color={C.down} strokeWidth={1}>
                <DashPathEffect intervals={[4, 4]} />
              </Line>
              <Rect
                x={x - bw / 2 + 0.5}
                y={yTop + 0.5}
                width={bw - 1}
                height={bh}
                color={C.down}
                style="stroke"
                strokeWidth={1}
              />
            </Group>
          )
        }
        const col = c.c >= c.o ? C.up : C.down
        return (
          <Group key={i}>
            <Line p1={vec(x, py(c.h))} p2={vec(x, py(c.l))} color={col} strokeWidth={Math.max(1, k * 1.2)} />
            <Rect x={x - bw / 2} y={yTop} width={bw} height={bh} color={col} />
          </Group>
        )
      })}
      {w.coins.map((c, i) => {
        if (c.taken || c.x < camX - CANDLE_W || c.x > camX + width / k + CANDLE_W) return null
        const x = sx(c.x)
        const y = sy(c.y)
        const d = Skia.PathBuilder.Make()
          .moveTo(x, y - 7)
          .lineTo(x + 7, y)
          .lineTo(x, y + 7)
          .lineTo(x - 7, y)
          .close()
          .build()
        return <Path key={i} path={d} color={C.coin} />
      })}
      <Line p1={vec(0, Math.round(ry) + 0.5)} p2={vec(width, Math.round(ry) + 0.5)} color={color} strokeWidth={1}>
        <DashPathEffect intervals={[2, 3]} />
      </Line>
      {font && (
        <Group>
          <Rect x={width - tagW} y={ry - 9} width={tagW} height={18} color={color} />
          <Text x={width - tagW + 6} y={ry + 4} text={tag} font={font} color={C.ink} />
        </Group>
      )}
      {!blink && (
        <Group>
          <Path
            path={Skia.PathBuilder.Make()
              .addCircle(rx, cy, BADGE_R * 1.25)
              .build()}
            color={ring}
            style="stroke"
            strokeWidth={1}
            opacity={0.25}
          />
          <Path path={Skia.PathBuilder.Make().addCircle(rx, cy, BADGE_R).build()} color={C.ink} />
          <Path
            path={Skia.PathBuilder.Make().addCircle(rx, cy, BADGE_R).build()}
            color={ring}
            style="stroke"
            strokeWidth={1.5}
          />
          {MARK.flatMap((row, r) =>
            [...row].map((ch, col) =>
              ch === 'X' ? (
                <Rect
                  key={`${r}-${col}`}
                  x={rx - 3.5 * unit + col * unit}
                  y={cy - 2.5 * unit + r * unit}
                  width={unit * 0.9}
                  height={unit * 0.9}
                  color={color}
                />
              ) : null,
            ),
          )}
        </Group>
      )}
    </Canvas>
  )
}
