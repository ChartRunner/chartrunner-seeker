import { describe, expect, it } from 'vitest'
import { openLinkSrc } from './handoff'

describe('open link', () => {
  it('reads src from the widget link', () => {
    expect(openLinkSrc('chartrunner-seeker://open?src=widget')).toBe('widget')
    expect(openLinkSrc('chartrunner-seeker:///open?src=reminder')).toBe('reminder')
    expect(openLinkSrc('chartrunner-seeker://open')).toBe('')
  })
  it('ignores other links', () => {
    expect(openLinkSrc('chartrunner-seeker://run?id=solana')).toBeNull()
    expect(openLinkSrc('https://app.chartrunner.xyz')).toBeNull()
  })
})
