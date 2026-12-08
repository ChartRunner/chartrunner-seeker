import { Canvas, Path, Skia } from '@shopify/react-native-skia'
import { useMemo } from 'react'
import { C } from '../constants/theme'

export function sparkPath(values: number[], width: number, height: number): string {
  if (values.length < 2) return ''
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const span = hi - lo || 1
  return values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * width
      const y = height - ((v - lo) / span) * height
      return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')
}

export function Sparkline({ values, width, height }: { values: number[]; width: number; height: number }) {
  const path = useMemo(
    () => Skia.Path.MakeFromSVGString(sparkPath(values, width, height) || 'M0 0'),
    [values, width, height],
  )
  if (values.length < 2 || !path) return null
  const up = values[values.length - 1] >= values[0]
  return (
    <Canvas style={{ width, height }}>
      <Path path={path} color={up ? C.up : C.down} style="stroke" strokeWidth={2} />
    </Canvas>
  )
}
