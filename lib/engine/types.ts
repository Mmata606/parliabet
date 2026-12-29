export type Outcome = 'home' | 'draw' | 'away'

export type MatchOdds = {
  home: number
  draw: number
  away: number
}

export type MatchResult = {
  id: string | number
  kickoff: string
  homeTeam: string
  awayTeam: string
  homeGoals: number | null
  awayGoals: number | null
  odds?: MatchOdds | null
}

export function isPlayed(
  match: Pick<MatchResult, 'homeGoals' | 'awayGoals'>,
): match is Pick<MatchResult, 'homeGoals' | 'awayGoals'> & {
  homeGoals: number
  awayGoals: number
} {
  return match.homeGoals !== null && match.awayGoals !== null
}

export type TeamStrength = {
  attack: number
  defence: number
}

export interface Indicator<T = unknown> {
  readonly key: string
  value(team: string, date: Date): T
  update(match: MatchResult): void
}

export type IndicatorSnapshot = {
  elo: { home: number; away: number }
  goalStrength: {
    home: TeamStrength
    away: TeamStrength
    leagueHomeAvg: number
    leagueAwayAvg: number
  }
  form: { home: number | null; away: number | null }
  rest: { home: number | null; away: number | null }
}

export type MatchPrediction = {
  home: number
  draw: number
  away: number
  expectedHomeGoals: number
  expectedAwayGoals: number
  tilt: number
  mostLikelyScore: { home: number; away: number; probability: number }
}

export type MatchAnalysis = {
  match: MatchResult
  snapshot: IndicatorSnapshot
  prediction: MatchPrediction
  outcome: Outcome | null
}

export type TeamHistoryPoint = {
  date: string
  matchId: string | number
  opponent: string
  venue: 'home' | 'away'
  result: 'W' | 'D' | 'L'
  goalsFor: number
  goalsAgainst: number
  elo: number
  attack: number
  defence: number
  form: number | null
  rest: number | null
}

export function outcomeOf(
  homeGoals: number | null,
  awayGoals: number | null,
): Outcome | null {
  if (homeGoals === null || awayGoals === null) return null
  if (homeGoals > awayGoals) return 'home'
  if (homeGoals < awayGoals) return 'away'
  return 'draw'
}
