/**
 * The runner pixel badge as SVG for the home-screen widgets: the 7 × 5 runner mark centred in a 9 × 5 grid,
 * as chartrunner-v2 apps/seeker/widget/res/drawable/widget_runner_badge.xml (Store app 1.0.1).
 */
export const BADGE_GRID = ['...XXX...', '..XXXXX..', '.XX.X.XX.', '.XXXXXXX.', '..X...X..'] as const

export function badgeSvg(color: string, cell: number): string {
  const w = BADGE_GRID[0].length * cell
  const h = BADGE_GRID.length * cell
  const s = cell * 0.92
  const rects = BADGE_GRID.flatMap((row, r) =>
    [...row].flatMap((ch, c) =>
      ch === 'X' ? [`<rect x="${c * cell}" y="${r * cell}" width="${s}" height="${s}" fill="${color}"/>`] : [],
    ),
  ).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${rects}</svg>`
}
