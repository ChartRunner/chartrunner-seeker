import { describe, expect, it } from 'vitest'
import { buildGenesisMessage, genesisMessageFresh, parseGenesisMessage } from './genesisMessage'

const addr = 'D2ehKLUQApN8ZxcANjwuTJC7bk7BMJn2voofXy17tCrs'

describe('genesis message', () => {
  it('round-trips', () => {
    const at = new Date('2026-12-09T10:00:00.000Z')
    expect(parseGenesisMessage(buildGenesisMessage(addr, at, 'abc12345'))).toEqual({
      address: addr,
      issuedAt: at.getTime(),
      nonce: 'abc12345',
    })
  })
  it('rejects anything that is not exactly our message', () => {
    const msg = buildGenesisMessage(addr, new Date(), 'abc12345')
    expect(parseGenesisMessage(msg + '\nextra')).toBeNull()
    expect(parseGenesisMessage(msg.replace('moves no funds', 'moves funds'))).toBeNull()
    expect(parseGenesisMessage('Wallet: ' + addr)).toBeNull()
  })
  it('is fresh for 10 minutes', () => {
    const now = Date.parse('2026-12-09T10:00:00Z')
    expect(genesisMessageFresh(now - 9 * 60_000, now)).toBe(true)
    expect(genesisMessageFresh(now - 11 * 60_000, now)).toBe(false)
    expect(genesisMessageFresh(now + 5 * 60_000, now)).toBe(false)
  })
})
