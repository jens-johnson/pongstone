/* ===========================================================================
 * glicko.spec.ts — validates the Glicko-2 engine against the reference example
 * ========================================================================= */

import { describe, expect, it } from 'vitest'

import { rate } from './glicko'

describe('rate (Glicko-2)', () => {
  // Glickman's worked example (glicko2.pdf): a 1500/200/0.06 player who beats
  // 1400/30, loses to 1550/100 and 1700/300. Expected ≈ 1464.06 / 151.52 / 0.05999.
  it('matches the reference worked example', () => {
    const next = rate({ rating: 1500, rd: 200, vol: 0.06 }, [
      { opponentRating: 1400, opponentRd: 30, score: 1 },
      { opponentRating: 1550, opponentRd: 100, score: 0 },
      { opponentRating: 1700, opponentRd: 300, score: 0 },
    ])
    expect(next.rating).toBeCloseTo(1464.06, 1)
    expect(next.rd).toBeCloseTo(151.52, 1)
    expect(next.vol).toBeCloseTo(0.05999, 4)
  })

  it('raises rating after a win and lowers it after a loss', () => {
    const start = { rating: 1500, rd: 200, vol: 0.06 }
    const won = rate(start, [{ opponentRating: 1500, opponentRd: 200, score: 1 }])
    const lost = rate(start, [{ opponentRating: 1500, opponentRd: 200, score: 0 }])
    expect(won.rating).toBeGreaterThan(1500)
    expect(lost.rating).toBeLessThan(1500)
  })

  it('shrinks the deviation as a player competes', () => {
    const next = rate({ rating: 1500, rd: 350, vol: 0.06 }, [
      { opponentRating: 1500, opponentRd: 200, score: 1 },
    ])
    expect(next.rd).toBeLessThan(350)
  })

  it('drifts the deviation upward over an empty period', () => {
    const next = rate({ rating: 1500, rd: 200, vol: 0.06 }, [])
    expect(next.rating).toBe(1500)
    expect(next.rd).toBeGreaterThan(200)
  })
})
