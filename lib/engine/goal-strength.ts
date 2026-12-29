import type { Indicator, MatchResult, TeamStrength } from './types'

export const ATTACK_DEFENCE_START = 1
export const HOME_AVG_START = 1.4
export const AWAY_AVG_START = 1.1
export const GOAL_LEARNING_RATE = 0.08
export const GOAL_STATE_MIN = 0.3
export const GOAL_STATE_MAX = 3
export const GOAL_AVG_RATE = 0.01

const clampState = (value: number) =>
  Math.min(GOAL_STATE_MAX, Math.max(GOAL_STATE_MIN, value))

export class GoalStrengthIndicator implements Indicator<TeamStrength> {
  readonly key = 'goal-strength'
  private attack = new Map<string, number>()
  private defence = new Map<string, number>()
  leagueHomeAvg = HOME_AVG_START
  leagueAwayAvg = AWAY_AVG_START

  value(team: string, _date: Date): TeamStrength {
    return {
      attack: this.attack.get(team) ?? ATTACK_DEFENCE_START,
      defence: this.defence.get(team) ?? ATTACK_DEFENCE_START,
    }
  }

  expectedGoals(homeTeam: string, awayTeam: string): { home: number; away: number } {
    const home = this.value(homeTeam, new Date(0))
    const away = this.value(awayTeam, new Date(0))
    return {
      home: this.leagueHomeAvg * home.attack * away.defence,
      away: this.leagueAwayAvg * away.attack * home.defence,
    }
  }

  update(match: MatchResult): void {
    if (match.homeGoals === null || match.awayGoals === null) return
    const date = new Date(match.kickoff)
    const home = this.value(match.homeTeam, date)
    const away = this.value(match.awayTeam, date)

    const expectedHome = this.leagueHomeAvg * home.attack * away.defence
    const expectedAway = this.leagueAwayAvg * away.attack * home.defence

    const homeResidual = match.homeGoals / expectedHome - 1
    const awayResidual = match.awayGoals / expectedAway - 1

    this.attack.set(
      match.homeTeam,
      clampState(home.attack * (1 + GOAL_LEARNING_RATE * homeResidual)),
    )
    this.defence.set(
      match.awayTeam,
      clampState(away.defence * (1 + GOAL_LEARNING_RATE * homeResidual)),
    )
    this.attack.set(
      match.awayTeam,
      clampState(away.attack * (1 + GOAL_LEARNING_RATE * awayResidual)),
    )
    this.defence.set(
      match.homeTeam,
      clampState(home.defence * (1 + GOAL_LEARNING_RATE * awayResidual)),
    )

    this.leagueHomeAvg += GOAL_AVG_RATE * (match.homeGoals - this.leagueHomeAvg)
    this.leagueAwayAvg += GOAL_AVG_RATE * (match.awayGoals - this.leagueAwayAvg)
  }
}
