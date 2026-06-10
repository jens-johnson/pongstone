/* ===========================================================================
 * glicko.ts — Glicko-2 rating algorithm (Glickman). Pure, no I/O.
 *
 * One call to `rate()` applies a single rating period (a set of match results)
 * to a player. We treat each game as a one-period update for its participants;
 * Peridot's 1v1v1 is two opponents in one period. Inputs/outputs are on the
 * familiar 1500-centered scale (RD 350 / volatility 0.06 defaults).
 *
 * See: http://www.glicko.net/glicko/glicko2.pdf
 * ========================================================================= */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** A player's rating state on the public (1500-centered) scale. */
export interface Rating {
  rating: number
  rd: number
  vol: number
}

/** One match within a rating period: an opponent + the score against them. */
export interface MatchResult {
  opponentRating: number
  opponentRd: number
  /** 1 = win, 0.5 = draw, 0 = loss. */
  score: number
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const SCALE = 173.7178 // Glicko-2 scale factor
const DEFAULT_TAU = 0.5 // system volatility constraint
const CONVERGENCE = 1e-6

// ---------------------------------------------------------------------------
// Internal helpers (Glicko-2 scale)
// ---------------------------------------------------------------------------

function g(phi: number): number {
  return 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI))
}

function expectedScore(mu: number, muJ: number, phiJ: number): number {
  return 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)))
}

// ---------------------------------------------------------------------------
// Public
// ---------------------------------------------------------------------------

/**
 * Apply one Glicko-2 rating period to `player`, returning the updated rating.
 *
 * With no results, only the deviation drifts upward (inactivity); otherwise
 * the full Glicko-2 update runs, including the iterative volatility solve.
 *
 * @example
 * // Glickman's worked example → ~{ rating: 1464.06, rd: 151.52, vol: 0.05999 }
 * rate({ rating: 1500, rd: 200, vol: 0.06 }, [
 *   { opponentRating: 1400, opponentRd: 30, score: 1 },
 *   { opponentRating: 1550, opponentRd: 100, score: 0 },
 *   { opponentRating: 1700, opponentRd: 300, score: 0 },
 * ])
 */
export function rate(player: Rating, results: MatchResult[], tau = DEFAULT_TAU): Rating {
  const phi = player.rd / SCALE

  // No games: deviation grows by the current volatility; rating unchanged.
  if (results.length === 0) {
    return {
      rating: player.rating,
      rd: Math.sqrt(phi * phi + player.vol ** 2) * SCALE,
      vol: player.vol,
    }
  }

  const mu = (player.rating - 1500) / SCALE
  const sigma = player.vol

  // Steps 3–4: estimated variance v and the rating-change numerator.
  let vInv = 0
  let scoreDelta = 0
  for (const r of results) {
    const muJ = (r.opponentRating - 1500) / SCALE
    const phiJ = r.opponentRd / SCALE
    const gj = g(phiJ)
    const e = expectedScore(mu, muJ, phiJ)
    vInv += gj * gj * e * (1 - e)
    scoreDelta += gj * (r.score - e)
  }
  const v = 1 / vInv
  const delta = v * scoreDelta

  // Step 5: new volatility σ' via the Illinois (regula falsi) iteration.
  const a = Math.log(sigma * sigma)
  const f = (x: number): number => {
    const ex = Math.exp(x)
    const d2 = delta * delta
    return (
      (ex * (d2 - phi * phi - v - ex)) / (2 * (phi * phi + v + ex) ** 2) - (x - a) / (tau * tau)
    )
  }

  let lo = a
  let hi: number
  if (delta * delta > phi * phi + v) {
    hi = Math.log(delta * delta - phi * phi - v)
  } else {
    let k = 1
    while (f(a - k * tau) < 0) k++
    hi = a - k * tau
  }

  let fLo = f(lo)
  let fHi = f(hi)
  while (Math.abs(hi - lo) > CONVERGENCE) {
    const c = lo + ((lo - hi) * fLo) / (fHi - fLo)
    const fC = f(c)
    if (fC * fHi <= 0) {
      lo = hi
      fLo = fHi
    } else {
      fLo = fLo / 2
    }
    hi = c
    fHi = fC
  }
  const sigmaPrime = Math.exp(lo / 2)

  // Steps 6–8: pre-rating-period deviation, new deviation, new rating.
  const phiStar = Math.sqrt(phi * phi + sigmaPrime * sigmaPrime)
  const phiPrime = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v)
  const muPrime = mu + phiPrime * phiPrime * scoreDelta

  return { rating: SCALE * muPrime + 1500, rd: SCALE * phiPrime, vol: sigmaPrime }
}
