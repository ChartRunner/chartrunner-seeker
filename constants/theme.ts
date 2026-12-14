/** ChartRunner brand colours (chartrunner-v2 apps/web/app/globals.css and packages/game/src/render.ts). */
export const C = {
  ground: '#0a0a0a',
  ink: '#0b0b0a',
  grid: '#161616',
  texture: '#262626',
  surface: '#151515',
  raised: '#212121',
  line: '#2e2e2e',
  border: '#333333',
  dim: '#8e8e8a',
  muted: '#8c8c88',
  type: '#f4f4f1',
  signal: '#c6f432',
  up: '#c6f432',
  down: '#ff5b4f',
  coin: '#ffd23f',
  genesis: '#9b7bff',
  genesis2: '#3de0ff',
} as const

/**
 * Geist and Geist Mono (OFL, assets/fonts), bundled by the expo-font plugin in app.json. On Android the family is
 * the file name, so each weight is its own family; never set fontWeight on top (Android would fake a bold).
 */
export const F = {
  sans: 'Geist-Regular',
  sansMedium: 'Geist-Medium',
  sansSemi: 'Geist-SemiBold',
  mono: 'GeistMono-Regular',
  monoMedium: 'GeistMono-Medium',
  monoSemi: 'GeistMono-SemiBold',
} as const

/** Kept for existing imports: the mono face. */
export const MONO = F.mono

/** Brand tracking for mono caps labels: +6 % of the font size. */
export const track = (size: number) => size * 0.06

/** Brand rule: no rounded corners anywhere except the app icon. */
export const RADIUS = 0
