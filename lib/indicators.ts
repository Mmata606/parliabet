import { mapWithConcurrency } from './async'
import {
  runEngine,
  type IndicatorSnapshot,
  type MatchAnalysis,
  type MatchResult,
  type TeamHistoryPoint,
} from './engine'
import { fetchTeamSchedule, seasonYearForDateKey, type TeamScheduleEvent } from './espn'
import { getLeagueStandings } from './standings'
import type { EnrichedFixture } from './types'

const REPLAY_TTL_MS = 120_000

export type FixtureIndicators = {
  snapshot: IndicatorSnapshot
  homeHistory: TeamHistoryPoint[]
  awayHistory: TeamHistoryPoint[]
}

type LeagueReplay = {
  matches: MatchResult[]
  analyses: Map<string, MatchAnalysis>
  history: Record<string, TeamHistoryPoint[]>
}

const replayCache = new Map<string, { value: LeagueReplay; expiresAt: number }>()
const replayInFlight = new Map<string, Promise<LeagueReplay | null>>()

function scheduleToResult(event: TeamScheduleEvent, teamName: string): MatchResult | null {
  if (event.state !== 'post') return null
  if (event.teamScore === null || event.opponentScore === null) return null
  if (!event.opponentName) return null
  const atHome = event.homeAway === 'home'
  return {
    id: event.id,
    kickoff: event.date,
    homeTeam: atHome ? teamName : event.opponentName,
    awayTeam: atHome ? event.opponentName : teamName,
    homeGoals: atHome ? event.teamScore : event.opponentScore,
    awayGoals: atHome ? event.opponentScore : event.teamScore,
  }
}

async function buildLeagueReplay(
  leagueSlug: string,
  season: number,
): Promise<LeagueReplay | null> {
  const standings = await getLeagueStandings(leagueSlug)
  if (!standings || standings.rows.length === 0) return null

  const schedules = await mapWithConcurrency(standings.rows, 8, (row) =>
    fetchTeamSchedule(leagueSlug, row.teamId, season).catch(() => [] as TeamScheduleEvent[]),
  )

  // Every league fixture appears on both teams' schedules, so merging them and
  // keeping the first copy per ESPN event gives one complete result set.
  const byEvent = new Map<string, MatchResult>()
  standings.rows.forEach((row, index) => {
    for (const event of schedules[index]) {
      if (byEvent.has(event.id)) continue
      const result = scheduleToResult(event, row.name)
      if (result) byEvent.set(event.id, result)
    }
  })

  if (byEvent.size === 0) return null

  const matches = [...byEvent.values()]
  const { analyses, history } = runEngine(matches)
  return {
    matches,
    analyses: new Map(analyses.map((analysis) => [String(analysis.match.id), analysis])),
    history,
  }
}

async function getLeagueReplay(
  leagueSlug: string,
  season: number,
): Promise<LeagueReplay | null> {
  const key = `${leagueSlug}:${season}`
  const cached = replayCache.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.value

  const pending = replayInFlight.get(key)
  if (pending) return pending

  const request = buildLeagueReplay(leagueSlug, season)
    .then((value) => {
      if (value) {
        replayCache.set(key, { value, expiresAt: Date.now() + REPLAY_TTL_MS })
      }
      return value
    })
    .catch((error) => {
      console.log('[v0] Indicator replay unavailable:', leagueSlug, error)
      return null
    })
    .finally(() => {
      replayInFlight.delete(key)
    })

  replayInFlight.set(key, request)
  return request
}

function historyBefore(
  history: Record<string, TeamHistoryPoint[]>,
  team: string,
  dateKey: string,
): TeamHistoryPoint[] {
  // Same-day results are excluded so the snapshot only reflects matches
  // played strictly before the fixture's Africa/Johannesburg calendar day.
  return (history[team] ?? []).filter((point) => point.date < dateKey)
}

export async function getFixtureIndicators(
  fixture: EnrichedFixture,
): Promise<FixtureIndicators | null> {
  const season = seasonYearForDateKey(fixture.dateKey)
  const replay = await getLeagueReplay(fixture.leagueSlug, season)
  if (!replay) return null

  let analysis = replay.analyses.get(fixture.eventId)
  let history = replay.history

  if (!analysis) {
    // Fixtures that are not in the completed-results replay still get a read
    // from the current indicator state, predicted before later results apply.
    const probe: MatchResult = {
      id: fixture.eventId,
      kickoff: fixture.date,
      homeTeam: fixture.home.name,
      awayTeam: fixture.away.name,
      homeGoals: null,
      awayGoals: null,
    }
    const run = runEngine([...replay.matches, probe])
    analysis = run.analyses.find((item) => String(item.match.id) === fixture.eventId)
    history = run.history
    if (!analysis) return null
  }

  return {
    snapshot: analysis.snapshot,
    homeHistory: historyBefore(history, analysis.match.homeTeam, fixture.dateKey),
    awayHistory: historyBefore(history, analysis.match.awayTeam, fixture.dateKey),
  }
}
