import { cache } from 'react'
import fallbackSnapshot from './fallback-snapshot.json'
import { fetchFixtureWindow, fetchPlayerWatch } from './espn'
import { dateKeyInTimeZone, formatShortDate } from './format'
import { LEAGUES } from './leagues'
import { getTeamLineup } from './lineups'
import { buildPrediction } from './model'
import { getInsiderWire, getTeamNews } from './news'
import { getLeagueStandings } from './standings'
import type {
  EnrichedFixture,
  Fixture,
  InsiderItem,
  LeagueStandings,
  Matchweek,
  PlayerWatch,
  TeamLineup,
  TeamNewsItem,
} from './types'

const WINDOW_DAYS = 9
const DATA_NOTE =
  'Fixtures, tables, form and player output: ESPN public data. Headlines: Google News RSS. Ratings and probabilities: Parliabet model.'

function chooseDefaultDate(
  dates: Matchweek['dates'],
  todayKey: string,
): string {
  const nearDates = dates.filter((date) => date.key >= todayKey).slice(0, 3)
  if (!nearDates.length) return dates[0]?.key || todayKey
  return [...nearDates].sort(
    (a, b) => b.count - a.count || a.key.localeCompare(b.key),
  )[0].key
}

function buildMatchweek(
  rawFixtures: Fixture[],
  insiderWire: InsiderItem[],
  todayKey: string,
  dataMode: 'live' | 'snapshot',
  dataNote: string,
): Matchweek {
  const fixtures: EnrichedFixture[] = rawFixtures.map((fixture) => ({
    ...fixture,
    prediction: buildPrediction(fixture),
  }))

  const countByDate = new Map<string, number>()
  const countByLeague = new Map<string, number>()
  for (const fixture of fixtures) {
    countByDate.set(fixture.dateKey, (countByDate.get(fixture.dateKey) ?? 0) + 1)
    countByLeague.set(fixture.leagueSlug, (countByLeague.get(fixture.leagueSlug) ?? 0) + 1)
  }

  const dates = [...countByDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, count]) => ({
      key,
      label: formatShortDate(key),
      shortLabel: formatShortDate(key),
      count,
      isToday: key === todayKey,
    }))

  const defaultDateKey =
    dates.length > 0
      ? chooseDefaultDate(dates, todayKey)
      : todayKey

  const leagues = LEAGUES.map((league) => ({
    slug: league.slug,
    name: league.name,
    shortName: league.shortName,
    country: league.country,
    countryCode: league.countryCode,
    count: countByLeague.get(league.slug) ?? 0,
  }))

  const rankedBankers = [...fixtures].sort(
    (a, b) =>
      b.prediction.banker.probability - a.prediction.banker.probability ||
      b.prediction.homeMetrics.overallRating +
        b.prediction.awayMetrics.overallRating -
        (a.prediction.homeMetrics.overallRating + a.prediction.awayMetrics.overallRating),
  )
  const topPickId = rankedBankers[0]?.id ?? ''
  const plusOnePool = [...fixtures]
    .filter((fixture) => fixture.id !== topPickId)
    .sort((a, b) => {
      const scoreA =
        a.prediction.plusOne.probability * (0.7 + a.prediction.confidence * 0.3)
      const scoreB =
        b.prediction.plusOne.probability * (0.7 + b.prediction.confidence * 0.3)
      return scoreB - scoreA
    })
  // Show both branches of the rule: two BTTS-first picks and two best fallbacks.
  const plusOneIds = [
    ...plusOnePool.filter((fixture) => fixture.prediction.plusOneRule === 'btts').slice(0, 2),
    ...plusOnePool.filter((fixture) => fixture.prediction.plusOneRule === 'fallback').slice(0, 2),
  ]
    .sort((a, b) => b.prediction.plusOne.probability - a.prediction.plusOne.probability)
    .map((fixture) => fixture.id)

  return {
    generatedAt: new Date().toISOString(),
    todayKey,
    defaultDateKey,
    dates,
    leagues,
    fixtures,
    topPickId,
    plusOneIds,
    insiderWire,
    dataMode,
    dataNote,
  }
}

const MATCHWEEK_TTL_MS = 60_000

type MatchweekSnapshot = {
  value: Matchweek
  expiresAt: number
}

let matchweekSnapshot: MatchweekSnapshot | null = null
let matchweekRequest: Promise<Matchweek> | null = null

async function loadMatchweek(): Promise<Matchweek> {
  const todayKey = dateKeyInTimeZone()
  let insiderWire: InsiderItem[] = []
  try {
    insiderWire = await getInsiderWire()
  } catch (error) {
    console.log('[v0] Wire unavailable while building matchweek:', error)
  }

  let liveFixtures: Fixture[] = []
  try {
    liveFixtures = await fetchFixtureWindow(todayKey, WINDOW_DAYS)
  } catch (error) {
    console.log('[v0] Live fixture window unavailable:', error)
  }

  if (liveFixtures.length > 0) {
    return buildMatchweek(liveFixtures, insiderWire, todayKey, 'live', DATA_NOTE)
  }

  const snapshot = fallbackSnapshot as unknown as Matchweek
  if (snapshot.fixtures?.length) {
    const wire = insiderWire.length ? insiderWire : snapshot.insiderWire || []
    return {
      ...snapshot,
      generatedAt: new Date().toISOString(),
      insiderWire: wire,
      dataMode: 'snapshot',
      dataNote:
        'Live fixture feed is unavailable right now. Showing the last captured matchweek; every probability is still calculated by the Parliabet model.',
    }
  }

  return buildMatchweek([], insiderWire, todayKey, 'snapshot', DATA_NOTE)
}

// Re-rendering the page seconds later (for example the refresh the dev client
// fires after a file sync) must return the same snapshot, otherwise live data
// shifts underneath a hydrating tree.
export const getMatchweek = cache(async (): Promise<Matchweek> => {
  const nowMs = Date.now()
  if (matchweekSnapshot && matchweekSnapshot.expiresAt > nowMs) {
    return matchweekSnapshot.value
  }

  if (!matchweekRequest) {
    const requestedAt = nowMs
    matchweekRequest = loadMatchweek()
      .then((value) => {
        matchweekSnapshot = {
          value,
          expiresAt: requestedAt + MATCHWEEK_TTL_MS,
        }
        return value
      })
      .finally(() => {
        matchweekRequest = null
      })
  }

  return matchweekRequest
})

export const getFixtureById = cache(async (id: string) => {
  const matchweek = await getMatchweek()
  return matchweek.fixtures.find((fixture) => fixture.id === id) ?? null
})

export type MatchExtras = {
  homePlayers: PlayerWatch[]
  awayPlayers: PlayerWatch[]
  teamNews: TeamNewsItem[]
  related: EnrichedFixture[]
  matchweek: Matchweek
  lineups: { home: TeamLineup | null; away: TeamLineup | null }
  standings: LeagueStandings | null
}

export async function getMatchExtras(id: string): Promise<MatchExtras | null> {
  const matchweek = await getMatchweek()
  const fixture = matchweek.fixtures.find((item) => item.id === id)
  if (!fixture) return null

  const lineupInput = {
    leagueSlug: fixture.leagueSlug,
    eventId: fixture.eventId,
    status: fixture.status,
    todayKey: matchweek.todayKey,
  }

  const [homePlayers, awayPlayers, teamNews, homeLineup, awayLineup, standings] =
    await Promise.all([
      fetchPlayerWatch(fixture.leagueSlug, fixture.home.id).catch(() => []),
      fetchPlayerWatch(fixture.leagueSlug, fixture.away.id).catch(() => []),
      getTeamNews(fixture.home.name, fixture.away.name).catch(() => []),
      getTeamLineup({ ...lineupInput, teamId: fixture.home.id }).catch(() => null),
      getTeamLineup({ ...lineupInput, teamId: fixture.away.id }).catch(() => null),
      getLeagueStandings(fixture.leagueSlug).catch(() => null),
    ])

  const related = [...matchweek.fixtures]
    .filter((item) => item.id !== fixture.id)
    .sort((a, b) => b.prediction.confidence - a.prediction.confidence)
    .slice(0, 3)

  return {
    homePlayers,
    awayPlayers,
    teamNews,
    related,
    matchweek,
    lineups: { home: homeLineup, away: awayLineup },
    standings,
  }
}
