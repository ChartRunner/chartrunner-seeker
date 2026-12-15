import { beforeEach, describe, expect, it, vi } from 'vitest'

const opened = vi.fn(() => Promise.resolve())
vi.mock('./index', () => ({ openOriginal: () => opened() }))
vi.mock('../store', () => ({
  store: { streak: async () => ({ lastDay: null, days: 0, best: 0 }), setStreak: async () => {} },
}))
vi.mock('react-native', () => ({ AppState: { currentState: 'active', addEventListener: () => ({ remove() {} }) } }))

describe('handOff', () => {
  beforeEach(() => {
    vi.resetModules()
    opened.mockClear()
  })

  it('opens the browser once for the layout listener and /open, even 4 s apart', async () => {
    const { handOff } = await import('./handoff')
    await handOff('reminder', 1_000)
    await handOff('reminder', Date.now() + 4_000)
    expect(opened).toHaveBeenCalledTimes(1)
  })

  it('opens again for a new tap later', async () => {
    const { handOff } = await import('./handoff')
    await handOff('reminder')
    await handOff('reminder', Date.now() + 6_000)
    expect(opened).toHaveBeenCalledTimes(2)
  })
})
