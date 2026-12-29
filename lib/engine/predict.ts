import { MAX_GOALS, poissonPmf } from './poisson'
import type { MatchPrediction, Outcome, TeamStrength } from './types'

export function topPick(prediction: Pick<MatchPrediction, 'home' | 'draw' | 'away'>): Outcome {
  const { home, draw, away } = prediction
  if (home >= draw && home >= away) return 'home'
  if (away >= draw) return 'away'
  return 'draw'
}

export const DEFAULT_ELO_WEIGHT = 0.5
export const DEFAULT_HOME_AVG = 1.4
export const DEFAULT_AWAY_AVG = 1.1

export type PredictionInput = {
  eloHome: number
  eloAway: number
  home: TeamStrength
  away: TeamStrength
  homeAvg?: number
  awayAvg?: number
  eloWeight?: number
}

export function predictMatch({
  eloHome,
  eloAway,
  home,
  away,
  homeAvg = DEFAULT_HOME_AVG,
  awayAvg = DEFAULT_AWAY_AVG,
  eloWeight = DEFAULT_ELO_WEIGHT,
}: PredictionInput): MatchPrediction {
  const tilt = 10 ** ((eloWeight * (eloHome - eloAway)) / 400)

  const expectedHome = homeAvg * home.attack * away.defence * tilt
  const expectedAway = (awayAvg * away.attack * home.defence) / tilt

  const homePmf = poissonPmf(expectedHome)
  const awayPmf = poissonPmf(expectedAway)

  let homeWin = 0
  let draw = 0
  let awayWin = 0
  let best = { home: 0, away: 0, probability: -1 }

  for (let h = 0; h <= MAX_GOALS; h++) {
    for (let a = 0; a <= MAX_GOALS; a++) {
      const probability = homePmf[h] * awayPmf[a]
      if (h > a) homeWin += probability
      else if (h === a) draw += probability
      else awayWin += probability
      if (probability > best.probability) {
        best = { home: h, away: a, probability }
      }
    }
  }

  const total = homeWin + draw + awayWin

  return {
    home: homeWin / total,
    draw: draw / total,
    away: awayWin / total,
    expectedHomeGoals: expectedHome,
    expectedAwayGoals: expectedAway,
    tilt,
    mostLikelyScore: { ...best, probability: best.probability / total },
  }
}
