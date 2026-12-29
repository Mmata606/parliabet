import type { Indicator, MatchResult } from './types'

const DAY_MS = 24 * 60 * 60 * 1000

export class RestIndicator implements Indicator<number | null> {
  readonly key = 'rest'
  private lastKickoff = new Map<string, number>()

  value(team: string, date: Date): number | null {
    const last = this.lastKickoff.get(team)
    if (last === undefined) return null
    return Math.max(0, Math.floor((date.getTime() - last) / DAY_MS))
  }

  update(match: MatchResult): void {
    if (match.homeGoals === null || match.awayGoals === null) return
    const kickoff = new Date(match.kickoff).getTime()
    this.lastKickoff.set(match.homeTeam, kickoff)
    this.lastKickoff.set(match.awayTeam, kickoff)
  }
}
