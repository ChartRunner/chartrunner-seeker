import { View } from 'react-native'
import { C } from '../constants/theme'
import { BADGE_GRID } from '../widgets/badge'

/**
 * The runner pixel badge in the app (same 9 × 5 grid as the widgets). With `ring` it sits in the round badge of the
 * game, as the Genesis runner does: violet ring, cyan mark.
 */
export function RunnerBadge({ color = C.signal, cell = 2, ring }: { color?: string; cell?: number; ring?: string }) {
  const grid = (
    <View>
      {BADGE_GRID.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {[...row].map((ch, c) => (
            <View
              key={c}
              style={{ width: cell, height: cell, backgroundColor: ch === 'X' ? color : 'transparent', margin: 0 }}
            />
          ))}
        </View>
      ))}
    </View>
  )
  if (!ring) return grid
  const d = cell * 9 + cell * 4
  return (
    <View
      style={{
        width: d,
        height: d,
        borderRadius: d / 2,
        borderWidth: 1.5,
        borderColor: ring,
        backgroundColor: C.ink,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {grid}
    </View>
  )
}
