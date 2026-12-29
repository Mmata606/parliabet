import type { Indicator, MatchResult } from './types'

export const FORM_WINDOW = 5

export class FormIndicator implements Indicator<number | null> {
  readonly key = 'form'
  private points = new Map<string, Array<0 | 1 | 3>>()

  value(team: string, _date: Date): number | null {
    const recent = (this.points.get(team) ?? []).slice(-FORM_WINDOW)
    if (recent.length === 0) return null
    return recent.reduce<number>((sum, points) => sum + points, 0) / recent.length
  }

  update(match: MatchResult): void {
    if (match.homeGoals === null || match.awayGoals === null) return
    const homePoints = match.homeGoals > match.awayGoals ? 3 : match.homeGoals === match.awayGoals ? 1 : 0
    const awayPoints = match.awayGoals > match.homeGoals ? 3 : match.homeGoals === match.awayGoals ? 1 : 0
    this.push(match.homeTeam, homePoints)
    this.push(match.awayTeam, awayPoints)
  }

  private push(team: string, points: 0 | 1 | 3): void {
    const list = this.points.get(team) ?? []
    list.push(points)
    this.points.set(team, list)
  }
}
