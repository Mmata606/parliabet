import 'server-only'

import { asc, eq } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { cache } from 'react'
import { db } from '@/lib/db'
import { leagues, matches, teams } from '@/lib/db/schema'
import {
  runEngine,
  topPick,
  type MatchAnalysis,
  type MatchOdds,
  type MatchResult,
  type TeamHistoryPoint,
} from '@/lib/engine'

export type BoardMatch = MatchResult & {
  id: number
  leagueId: number
  leagueName: string
  leagueIsDemo: boolean
  isDemo: boolean
  odds: MatchOdds | null
}

const homeTeams = alias(teams, 'home_teams')
const awayTeams = alias(teams, 'away_teams')

export const getBoardMatches = cache(async (): Promise<BoardMatch[]> => {
  const rows = await db
    .select({
      id: matches.id,
      leagueId: matches.leagueId,
      leagueName: leagues.name,
      leagueIsDemo: leagues.isDemo,
      homeTeam: homeTeams.name,
      awayTeam: awayTeams.name,
      kickoff: matches.kickoff,
      homeGoals: matches.homeGoals,
      awayGoals: matches.awayGoals,
      homeOdds: matches.homeOdds,
      drawOdds: matches.drawOdds,
      awayOdds: matches.awayOdds,
      isDemo: matches.isDemo,
    })
    .from(matches)
    .innerJoin(homeTeams, eq(homeTeams.id, matches.homeTeamId))
    .innerJoin(awayTeams, eq(awayTeams.id, matches.awayTeamId))
    .innerJoin(leagues, eq(leagues.id, matches.leagueId))
    .orderBy(asc(matches.kickoff), asc(matches.id))

  return rows.map((row) => {
    const odds =
      row.homeOdds !== null && row.drawOdds !== null && row.awayOdds !== null
        ? { home: Number(row.homeOdds), draw: Number(row.drawOdds), away: Number(row.awayOdds) }
        : null
    return {
      id: row.id,
      leagueId: row.leagueId,
      leagueName: row.leagueName,
      leagueIsDemo: row.leagueIsDemo,
      homeTeam: row.homeTeam,
      awayTeam: row.awayTeam,
      kickoff: row.kickoff.toISOString(),
      homeGoals: row.homeGoals,
      awayGoals: row.awayGoals,
      odds,
      isDemo: row.isDemo || row.leagueIsDemo,
    }
  })
})

export type BoardAnalysis = MatchAnalysis & { match: BoardMatch }

export type BoardData = {
  matches: BoardMatch[]
  analyses: BoardAnalysis[]
  history: Record<string, TeamHistoryPoint[]>
}

export const getBoardData = cache(async (): Promise<BoardData> => {
  const boardMatches = await getBoardMatches()
  const { analyses, history } = runEngine(boardMatches)
  return { matches: boardMatches, analyses: analyses as BoardAnalysis[], history }
})

export type MatchPageData = {
  match: BoardMatch
  analysis: BoardAnalysis
  homeHistory: TeamHistoryPoint[]
  awayHistory: TeamHistoryPoint[]
}

export const getMatchPageData = cache(async (id: number): Promise<MatchPageData | null> => {
  const data = await getBoardData()
  const match = data.matches.find((item) => item.id === id)
  if (!match) return null
  const analysis = data.analyses.find((item) => item.match.id === id)
  if (!analysis) return null

  return {
    match,
    analysis,
    homeHistory: data.history[match.homeTeam] ?? [],
    awayHistory: data.history[match.awayTeam] ?? [],
  }
})

export type ModelSummary = {
  finished: number
  upcoming: number
  picks: number
  hits: number
  hitRate: number | null
  leagues: number
  hasDemo: boolean
}

export function summariseModel(analyses: BoardAnalysis[]): ModelSummary {
  let finished = 0
  let upcoming = 0
  let picks = 0
  let hits = 0
  const leagueIds = new Set<number>()
  let hasDemo = false

  for (const analysis of analyses) {
    leagueIds.add(analysis.match.leagueId)
    if (analysis.match.isDemo) hasDemo = true

    if (analysis.outcome === null) {
      upcoming++
      continue
    }
    finished++
    picks++
    if (topPick(analysis.prediction) === analysis.outcome) hits++
  }

  return {
    finished,
    upcoming,
    picks,
    hits,
    hitRate: picks > 0 ? hits / picks : null,
    leagues: leagueIds.size,
    hasDemo,
  }
}
