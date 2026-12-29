import { describe, expect, it } from 'vitest'
import {
  AWAY_AVG_START,
  EloIndicator,
  ELO_HOME_ADVANTAGE,
  ELO_K,
  ELO_START,
  FormIndicator,
  GoalStrengthIndicator,
  HOME_AVG_START,
  RestIndicator,
  createDefaultIndicators,
  eloExpectedHome,
  kickoffAtSast,
  outcomeOf,
  poissonPmf,
  predictMatch,
  runEngine,
  sastDateKey,
  type MatchResult,
} from './index'

const match = (
  id: number,
  date: string,
  homeTeam: string,
  awayTeam: string,
  homeGoals: number,
  awayGoals: number,
): MatchResult => ({
  id,
  kickoff: kickoffAtSast(date, 15).toISOString(),
  homeTeam,
  awayTeam,
  homeGoals,
  awayGoals,
})

describe('poisson', () => {
  it('produces a valid probability mass function', () => {
    const pmf = poissonPmf(1.4)
    expect(pmf[0]).toBeCloseTo(Math.exp(-1.4), 10)
    // The 0-10 grid truncates the tail above 10 goals, which is negligible.
    expect(pmf.reduce((sum, p) => sum + p, 0)).toBeCloseTo(1, 5)
  })
})

describe('Elo', () => {
  it('uses the football Elo expected-score formula with home advantage', () => {
    expect(eloExpectedHome(1500, 1500)).toBeCloseTo(
      1 / (1 + 10 ** ((1500 - 1500 - ELO_HOME_ADVANTAGE) / 400)),
      12,
    )
    expect(eloExpectedHome(1600, 1500)).toBeGreaterThan(eloExpectedHome(1500, 1600))
  })

  it('starts every team at 1500 and moves ratings by K * (actual - expected)', () => {
    const elo = new EloIndicator()
    expect(elo.value('Alpha', new Date())).toBe(ELO_START)

    const expected = 1 / (1 + 10 ** ((1500 - 1500 - 60) / 400))
    elo.update(match(1, '2026-01-10', 'Alpha', 'Beta', 2, 0))
    const delta = ELO_K * (1 - expected)
    expect(elo.value('Alpha', new Date())).toBeCloseTo(1500 + delta, 10)
    expect(elo.value('Beta', new Date())).toBeCloseTo(1500 - delta, 10)
  })

  it('gives 0.5 for a draw and is zero-sum', () => {
    const elo = new EloIndicator()
    elo.update(match(1, '2026-01-10', 'Alpha', 'Beta', 1, 1))
    const total =
      elo.value('Alpha', new Date()) + elo.value('Beta', new Date())
    expect(total).toBeCloseTo(3000, 10)
    const alphaDelta = elo.value('Alpha', new Date()) - 1500
    expect(alphaDelta).toBeCloseTo(ELO_K * (0.5 - eloExpectedHome(1500, 1500)), 10)
  })
})

describe('goal strength', () => {
  it('starts at attack 1, defence 1 with league averages 1.4 / 1.1', () => {
    const gs = new GoalStrengthIndicator()
    expect(gs.value('Alpha', new Date())).toEqual({ attack: 1, defence: 1 })
    expect(gs.leagueHomeAvg).toBe(HOME_AVG_START)
    expect(gs.leagueAwayAvg).toBe(AWAY_AVG_START)
  })

  it('updates attack, defence and league averages from residuals', () => {
    const gs = new GoalStrengthIndicator()
    gs.update(match(1, '2026-01-10', 'Alpha', 'Beta', 2, 0))

    const rh = 2 / 1.4 - 1
    const ra = 0 / 1.1 - 1
    expect(gs.value('Alpha', new Date()).attack).toBeCloseTo(1 * (1 + 0.08 * rh), 10)
    expect(gs.value('Beta', new Date()).defence).toBeCloseTo(1 * (1 + 0.08 * rh), 10)
    expect(gs.value('Beta', new Date()).attack).toBeCloseTo(1 * (1 + 0.08 * ra), 10)
    expect(gs.value('Alpha', new Date()).defence).toBeCloseTo(1 * (1 + 0.08 * ra), 10)
    expect(gs.leagueHomeAvg).toBeCloseTo(1.4 + 0.01 * (2 - 1.4), 10)
    expect(gs.leagueAwayAvg).toBeCloseTo(1.1 + 0.01 * (0 - 1.1), 10)
  })

  it('clamps every rating between 0.3 and 3', () => {
    const gs = new GoalStrengthIndicator()
    for (let i = 0; i < 60; i++) {
      gs.update(match(i, '2026-01-10', 'Alpha', 'Beta', 9, 0))
    }
    const alpha = gs.value('Alpha', new Date())
    const beta = gs.value('Beta', new Date())
    expect(alpha.attack).toBeLessThanOrEqual(3)
    expect(alpha.defence).toBeGreaterThanOrEqual(0.3)
    expect(beta.defence).toBeLessThanOrEqual(3)
    expect(beta.attack).toBeGreaterThanOrEqual(0.3)
  })

  it('uses attack * opponent defence * league average for expected goals', () => {
    const gs = new GoalStrengthIndicator()
    gs.update(match(1, '2026-01-10', 'Alpha', 'Beta', 3, 1))
    const alpha = gs.value('Alpha', new Date())
    const beta = gs.value('Beta', new Date())
    expect(gs.expectedGoals('Alpha', 'Beta').home).toBeCloseTo(
      gs.leagueHomeAvg * alpha.attack * beta.defence,
      10,
    )
    expect(gs.expectedGoals('Alpha', 'Beta').away).toBeCloseTo(
      gs.leagueAwayAvg * beta.attack * alpha.defence,
      10,
    )
  })
})

describe('form', () => {
  it('returns null before any match and points per game over the last five', () => {
    const form = new FormIndicator()
    expect(form.value('Alpha', new Date())).toBeNull()
    form.update(match(1, '2026-01-01', 'Alpha', 'Beta', 1, 0))
    form.update(match(2, '2026-01-08', 'Gamma', 'Alpha', 1, 1))
    form.update(match(3, '2026-01-15', 'Alpha', 'Delta', 0, 2))
    expect(form.value('Alpha', new Date())).toBeCloseTo((3 + 1 + 0) / 3, 10)
    expect(form.value('Beta', new Date())).toBe(0)
  })

  it('only looks at the last five matches', () => {
    const form = new FormIndicator()
    for (let i = 0; i < 4; i++) {
      form.update(match(i, '2026-01-01', 'Alpha', 'Beta', 1, 0))
    }
    form.update(match(10, '2026-02-01', 'Alpha', 'Beta', 0, 1))
    form.update(match(11, '2026-02-08', 'Alpha', 'Beta', 1, 1))
    expect(form.value('Alpha', new Date())).toBeCloseTo((3 + 3 + 3 + 0 + 1) / 5, 10)
  })
})

describe('rest', () => {
  it('measures days since the previous match', () => {
    const rest = new RestIndicator()
    const firstKickoff = new Date(kickoffAtSast('2026-01-01', 15))
    expect(rest.value('Alpha', firstKickoff)).toBeNull()
    rest.update(match(1, '2026-01-01', 'Alpha', 'Beta', 1, 0))
    expect(rest.value('Alpha', new Date(kickoffAtSast('2026-01-08', 15)))).toBe(7)
    rest.update(match(2, '2026-01-08', 'Alpha', 'Beta', 1, 0))
    expect(rest.value('Alpha', new Date(kickoffAtSast('2026-01-11', 15)))).toBe(3)
  })
})

describe('prediction', () => {
  const base = {
    eloHome: 1500,
    eloAway: 1500,
    home: { attack: 1, defence: 1 },
    away: { attack: 1, defence: 1 },
    homeAvg: 1.4,
    awayAvg: 1.1,
  }

  it('returns normalised 1X2 probabilities from independent Poisson scores 0-10', () => {
    const p = predictMatch(base)
    expect(p.home + p.draw + p.away).toBeCloseTo(1, 12)
    expect(p.home).toBeGreaterThan(p.away)
    expect(p.expectedHomeGoals).toBeCloseTo(1.4, 10)
    expect(p.expectedAwayGoals).toBeCloseTo(1.1, 10)
    expect(p.mostLikelyScore.home).toBeLessThanOrEqual(10)
    expect(p.mostLikelyScore.away).toBeLessThanOrEqual(10)
  })

  it('tilts expected goals by 10^(w * eloDiff / 400)', () => {
    const w = 0.5
    const p = predictMatch({ ...base, eloHome: 1600, eloAway: 1500, eloWeight: w })
    const tilt = 10 ** ((w * 100) / 400)
    expect(p.tilt).toBeCloseTo(tilt, 12)
    expect(p.expectedHomeGoals).toBeCloseTo(1.4 * tilt, 10)
    expect(p.expectedAwayGoals).toBeCloseTo(1.1 / tilt, 10)
  })

  it('gives the stronger side a higher win probability', () => {
    const strong = predictMatch({ ...base, eloHome: 1650, eloAway: 1450 })
    const even = predictMatch(base)
    expect(strong.home).toBeGreaterThan(even.home)
    expect(strong.away).toBeLessThan(even.away)
  })
})

describe('runEngine (no data leakage)', () => {
  const dayOne: MatchResult[] = [
    match(1, '2026-01-10', 'Alpha', 'Beta', 4, 0),
    match(2, '2026-01-10', 'Gamma', 'Delta', 0, 3),
  ]
  const dayTwo: MatchResult[] = [match(3, '2026-01-17', 'Alpha', 'Gamma', 1, 1)]

  it('predicts every match on a day before applying any of that day’s results', () => {
    const { analyses } = runEngine([...dayTwo, ...dayOne].reverse())
    const first = analyses.find((a) => a.match.id === 1)!
    const second = analyses.find((a) => a.match.id === 2)!
    // Both matches on day one see untouched pre-day ratings.
    expect(first.snapshot.elo).toEqual({ home: 1500, away: 1500 })
    expect(second.snapshot.elo).toEqual({ home: 1500, away: 1500 })
    expect(first.prediction.expectedHomeGoals).toBeCloseTo(1.4, 10)
    expect(second.prediction.expectedHomeGoals).toBeCloseTo(1.4, 10)
  })

  it('orders results by date and applies earlier days before later predictions', () => {
    const { analyses, history } = runEngine([...dayTwo, ...dayOne])
    expect(analyses.map((a) => a.match.id)).toEqual([1, 2, 3])
    const third = analyses.find((a) => a.match.id === 3)!
    expect(third.snapshot.elo.home).toBeGreaterThan(1500)
    expect(third.snapshot.elo.away).toBeLessThan(1500)
    expect(third.snapshot.rest.home).toBe(7)
    expect(third.snapshot.goalStrength.leagueHomeAvg).not.toBe(HOME_AVG_START)
  })

  it('does not let a sibling result on the same day change another match’s prediction', () => {
    const baseline = runEngine(dayOne).analyses.find((a) => a.match.id === 1)!
    const altered = runEngine([
      dayOne[0],
      { ...dayOne[1], homeGoals: 6, awayGoals: 0 },
    ]).analyses.find((a) => a.match.id === 1)!
    expect(altered.prediction).toEqual(baseline.prediction)
    expect(altered.snapshot).toEqual(baseline.snapshot)
  })

  it('ignores future matches with no result yet while still predicting them', () => {
    const future: MatchResult = {
      id: 99,
      kickoff: kickoffAtSast('2026-02-01', 15).toISOString(),
      homeTeam: 'Alpha',
      awayTeam: 'Delta',
      homeGoals: null,
      awayGoals: null,
    }
    const { analyses, history } = runEngine([...dayOne, dayTwo[0], future])
    const predicted = analyses.find((a) => a.match.id === 99)!
    expect(predicted.outcome).toBeNull()
    expect(predicted.prediction.home).toBeGreaterThan(0)
    // Unplayed fixtures never enter a team's results history.
    expect(history.Alpha.map((h) => h.matchId)).toEqual([1, 3])
  })

  it('records a per-team history with indicator values after each result', () => {
    const { history } = runEngine([...dayOne, ...dayTwo])
    expect(history.Alpha).toHaveLength(2)
    const first = history.Alpha[0]
    expect(first.result).toBe('W')
    expect(first.opponent).toBe('Beta')
    expect(first.elo).toBeGreaterThan(1500)
    expect(first.form).toBe(3)
    expect(history.Gamma[0].result).toBe('L')
    expect(history.Gamma[1].result).toBe('D')
  })

  it('works with a custom plugged-in indicator', () => {
    const seen: string[] = []
    const custom = {
      key: 'custom',
      value: () => 1,
      update: (m: MatchResult) => seen.push(`${m.homeTeam}-${m.awayTeam}`),
    }
    const defaults = createDefaultIndicators()
    runEngine(dayOne, { indicators: [...defaults.all, custom] })
    expect(seen).toContain('Alpha-Beta')
  })

  it('groups days in Africa/Johannesburg time', () => {
    // 23:30 UTC on Jan 10 is 01:30 SAST on Jan 11.
    expect(sastDateKey('2026-01-10T23:30:00.000Z')).toBe('2026-01-11')
    const lateUtc = match(10, '2026-01-10', 'Alpha', 'Beta', 1, 0)
    lateUtc.kickoff = '2026-01-10T23:30:00.000Z'
    const sameSastNight = match(11, '2026-01-11', 'Gamma', 'Delta', 1, 0)
    sameSastNight.kickoff = '2026-01-11T00:30:00.000Z'
    const { analyses } = runEngine([lateUtc, sameSastNight])
    // Both fall on Jan 11 SAST so neither may influence the other.
    expect(analyses[1].snapshot.elo.home).toBe(1500)
  })

  it('derives the outcome from the score', () => {
    expect(outcomeOf(2, 1)).toBe('home')
    expect(outcomeOf(1, 1)).toBe('draw')
    expect(outcomeOf(0, 3)).toBe('away')
  })
})
