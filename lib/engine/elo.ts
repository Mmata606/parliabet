import type { Indicator, MatchResult } from './types'
import { outcomeOf } from './types'

export const ELO_START = 1500
export const ELO_K = 20
export const ELO_HOME_ADVANTAGE = 60

export function eloExpectedHome(home: number, away: number): number {
  return 1 / (1 + 10 ** ((away - home - ELO_HOME_ADVANTAGE) / 400))
}

export class EloIndicator implements Indicator<number> {
  readonly key = 'elo'
  private ratings = new Map<string, number>()

  value(team: string, _date: Date): number {
    return this.ratings.get(team) ?? ELO_START
  }

  update(match: MatchResult): void {
    const actual = outcomeOf(match.homeGoals, match.awayGoals)
    if (!actual) return
    const home = this.value(match.homeTeam, new Date(match.kickoff))
    const away = this.value(match.awayTeam, new Date(match.kickoff))
    const expected = eloExpectedHome(home, away)
    const score = actual === 'home' ? 1 : actual === 'draw' ? 0.5 : 0
    const delta = ELO_K * (score - expected)
    this.ratings.set(match.homeTeam, home + delta)
    this.ratings.set(match.awayTeam, away - delta)
  }
}
