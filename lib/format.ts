/** Price with sensible precision; a dash when there is no number. */
export function fmtPrice(p: number | null | undefined): string {
  if (p == null || !Number.isFinite(p)) return '–'
  if (p >= 1000) return `$${p.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
  if (p >= 1) return `$${p.toFixed(2)}`
  if (p >= 0.01) return `$${p.toFixed(4)}`
  return `$${p.toPrecision(3)}`
}

export function fmtPct(p: number | null | undefined): string {
  if (p == null || !Number.isFinite(p)) return '–'
  return `${p >= 0 ? '+' : ''}${p.toFixed(2)}%`
}

/** "14:05" in the phone's local time. */
export function fmtAsOf(ms: number): string {
  const d = new Date(ms)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}`
}
