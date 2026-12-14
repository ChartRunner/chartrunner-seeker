import { describe, expect, it } from 'vitest'
import { BADGE_GRID, badgeSvg } from './badge'

describe('runner badge', () => {
  it('is the 9 × 5 grid of the Store app widget badge', () => {
    expect(BADGE_GRID).toHaveLength(5)
    expect(BADGE_GRID.every((r) => r.length === 9)).toBe(true)
    // widget_runner_badge.xml has 22 cells
    expect(BADGE_GRID.join('').split('X').length - 1).toBe(22)
  })

  it('draws one rect per cell in the given colour', () => {
    const svg = badgeSvg('#c6f432', 2)
    expect(svg).toContain('width="18" height="10"')
    expect(svg.match(/<rect /g)).toHaveLength(22)
    expect(svg).not.toContain('fill="#000')
  })
})
