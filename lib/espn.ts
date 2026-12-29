import { mapWithConcurrency } from './async'
import { clamp, dateKeyInTimeZone, getWindowDateKeys } from './format'
import { LEAGUES, type League } from './leagues'
import { getSquad, squadToPlayerWatch } from './squad'
import type { Fixture, FixtureStatus, PlayerWatch, TeamStats } from './types'

const API_ROOT = 'https://site.api.espn.com/apis'
const REVALIDATE_SECONDS = 120
const FETCH_HEADERS = {
  Accept: 'application/json',
  'User-Agent': 'Mozilla/5.0 (compatible; Parliabet/1.0; football data reader)',
}

type EspnStat = {
  name?: string
  value?: number
  displayValue?: string
}

type EspnStandingsResponse = {
  children?: {
    standings?: {
      entries?: {
        team?: {
          id?: string
          displayName?: string
          shortDisplayName?: string
          name?: string
          abbreviation?: string
          logo?: string
          logos?: { href?: string }[]
        }
        stats?: EspnStat[]
      }[]
    }
  }[]
}

type EspnEvent = {
  id?: string
  date?: string
  competitions?: {
    date?: string
    venue?: {
      fullName?: string
      address?: { city?: string }
    }
    status?: {
      displayClock?: string
      type?: {
        state?: string
        description?: string
        shortDetail?: string
      }
    }
    competitors?: {
      homeAway?: string
      form?: string
      score?: string
      team?: {
        id?: string
        displayName?: string
        shortDisplayName?: string
        name?: string
        abbreviation?: string
        logo?: string
      }
    }[]
    broadcasts?: { names?: string[] }[]
    odds?: { details?: string; overUnder?: number }[]
  }[]
}

type EspnScoreboardResponse = {
  events?: EspnEvent[]
}

type LeagueTable = {
  teams: TeamStats[]
  byId: Map<string, TeamStats>
  size: number
  avgGoals: number
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: FETCH_HEADERS,
    next: { revalidate: REVALIDATE_SECONDS },
  })
  if (!response.ok) {
    throw new Error(`ESPN request failed (${response.status}) for ${url}`)
  }
  return (await response.json()) as T
}

export function seasonYearForDateKey(dateKey: string): number {
  const [year, month] = dateKey.split('-').map(Number)
  if (!Number.isFinite(year) || !Number.isFinite(month)) return new Date().getFullYear()
  return month >= 7 ? year : year - 1
}

function statNumber(stats: EspnStat[] | undefined, name: string): number {
  const value = stats?.find((stat) => stat.name === name)?.value
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

const EMPTY_TABLE: LeagueTable = {
  teams: [],
  byId: new Map(),
  size: 20,
  avgGoals: 1.36,
}

export async function fetchLeagueTable(league: League, season: number): Promise<LeagueTable> {
  const url = `${API_ROOT}/v2/sports/soccer/${league.slug}/standings?season=${season}`
  const data = await fetchJson<EspnStandingsResponse>(url)
  const entries = data.children?.[0]?.standings?.entries ?? []
  const rawTeams = entries
    .map((entry, index) => {
      const team = entry.team
      if (!team?.id) return null
      const stats = entry.stats
      const played = statNumber(stats, 'gamesPlayed')
      const gf = statNumber(stats, 'pointsFor')
      const ga = statNumber(stats, 'pointsAgainst')
      const points = statNumber(stats, 'points')
      const wins = statNumber(stats, 'wins')
      const draws = statNumber(stats, 'ties')
      const losses = statNumber(stats, 'losses')
      const rank = statNumber(stats, 'rank') || index + 1
      return {
        id: team.id,
        name: team.displayName || team.name || 'Unknown team',
        shortName: team.shortDisplayName || team.name || team.displayName || 'Team',
        abbreviation: team.abbreviation || (team.name || 'TEA').slice(0, 3).toUpperCase(),
        logo: team.logos?.[0]?.href || team.logo || '',
        rank,
        leagueSize: entries.length,
        played,
        wins,
        draws,
        losses,
        points,
        gf,
        ga,
        gd: gf - ga,
        form: '',
        leagueSlug: league.slug,
        leagueName: league.shortName,
        leagueAvgGoals: 1.36,
      } satisfies TeamStats
    })
    .filter((team): team is TeamStats => team !== null)

  const playedTeams = rawTeams.filter((team) => team.played > 0)
  const avgGoals = playedTeams.length
    ? clamp(
        playedTeams.reduce((sum, team) => sum + team.gf / team.played, 0) / playedTeams.length,
        1.15,
        1.7,
      )
    : 1.36

  const teams = rawTeams.map((team) => ({
    ...team,
    leagueSize: rawTeams.length,
    leagueAvgGoals: Number(avgGoals.toFixed(2)),
  }))

  return {
    teams,
    byId: new Map(teams.map((team) => [team.id, team])),
    size: teams.length,
    avgGoals: Number(avgGoals.toFixed(2)),
  }
}

function neutralTeam(
  league: League,
  table: LeagueTable,
  id: string,
  name: string,
  shortName: string,
  abbreviation: string,
  logo: string,
  form: string,
): TeamStats {
  const size = table.size || 20
  const avg = table.avgGoals || 1.36
  const games = 10
  return {
    id,
    name,
    shortName,
    abbreviation,
    logo,
    rank: Math.ceil(size / 2),
    leagueSize: size,
    played: games,
    wins: 3,
    draws: 3,
    losses: 4,
    points: 12,
    gf: Math.round(avg * games),
    ga: Math.round(avg * games),
    gd: 0,
    form: form || 'DDDDD',
    leagueSlug: league.slug,
    leagueName: league.shortName,
    leagueAvgGoals: avg,
  }
}

function mapFixture(event: EspnEvent, league: League, table: LeagueTable): Fixture | null {
  const competition = event.competitions?.[0]
  if (!event.id || !competition || !event.date) return null
  const homeCompetitor = competition.competitors?.find((team) => team.homeAway === 'home')
  const awayCompetitor = competition.competitors?.find((team) => team.homeAway === 'away')
  if (!homeCompetitor?.team || !awayCompetitor?.team) return null

  const buildTeam = (competitor: NonNullable<typeof homeCompetitor>): TeamStats => {
    const rawTeam = competitor.team ?? {}
    const base = rawTeam.id ? table.byId.get(rawTeam.id) : undefined
    const name = rawTeam.displayName || rawTeam.name || 'Unknown team'
    const shortName = rawTeam.shortDisplayName || rawTeam.name || name
    const abbreviation =
      rawTeam.abbreviation || (rawTeam.name || 'TEA').slice(0, 3).toUpperCase()
    const logo = rawTeam.logo || base?.logo || ''
    if (base) {
      return {
        ...base,
        name,
        shortName,
        abbreviation,
        logo,
        form: competitor.form || base.form || 'DDDDD',
        leagueSize: table.size || base.leagueSize,
        leagueAvgGoals: table.avgGoals || base.leagueAvgGoals,
      }
    }
    return neutralTeam(
      league,
      table,
      rawTeam.id || `${league.slug}-${abbreviation}`,
      name,
      shortName,
      abbreviation,
      logo,
      competitor.form || 'DDDDD',
    )
  }

  const home = buildTeam(homeCompetitor)
  const away = buildTeam(awayCompetitor)
  const state = competition.status?.type?.state
  const status: FixtureStatus = state === 'in' ? 'in' : state === 'post' ? 'post' : 'pre'
  const shortDetail = competition.status?.type?.shortDetail || competition.status?.type?.description
  const statusDetail =
    status === 'in'
      ? shortDetail || competition.status?.displayClock || 'Live'
      : status === 'post'
        ? shortDetail || 'FT'
        : 'Scheduled'
  const progress =
    status === 'in' ? competition.status?.displayClock || shortDetail || '' : ''

  const parseScore = (score: string | undefined): number | null => {
    if (score === undefined || score === null || score === '') return null
    const parsed = Number(score)
    return Number.isFinite(parsed) ? parsed : null
  }

  const odds = competition.odds?.[0]
  const broadcast =
    competition.broadcasts?.find((item) => (item.names?.length || 0) > 0)?.names?.[0] || ''

  return {
    id: `${league.slug}-${event.id}`,
    eventId: event.id,
    leagueSlug: league.slug,
    leagueName: league.shortName,
    leagueShortName: league.shortName,
    leagueCountry: league.country,
    leagueCode: league.countryCode,
    date: event.date,
    dateKey: dateKeyInTimeZone(event.date),
    venue: competition.venue?.fullName || '',
    city: competition.venue?.address?.city || '',
    broadcast,
    status,
    statusDetail,
    progress,
    home,
    away,
    homeScore: parseScore(homeCompetitor.score),
    awayScore: parseScore(awayCompetitor.score),
    oddsLabel: odds?.details || null,
    oddsTotal: typeof odds?.overUnder === 'number' ? odds.overUnder : null,
  }
}

async function fetchScoreboard(
  league: League,
  dateKey: string,
  table: LeagueTable,
): Promise<Fixture[]> {
  const compactDate = dateKey.replace(/-/g, '')
  const url = `${API_ROOT}/site/v2/sports/soccer/${league.slug}/scoreboard?dates=${compactDate}`
  const data = await fetchJson<EspnScoreboardResponse>(url)
  return (data.events ?? [])
    .map((event) => mapFixture(event, league, table))
    .filter((fixture): fixture is Fixture => fixture !== null)
}

export async function fetchFixtureWindow(
  startDateKey: string,
  days: number,
): Promise<Fixture[]> {
  const season = seasonYearForDateKey(startDateKey)
  const dateKeys = getWindowDateKeys(startDateKey, days)
  const tables = new Map<string, LeagueTable>()

  await Promise.all(
    LEAGUES.map(async (league) => {
      try {
        tables.set(league.slug, await fetchLeagueTable(league, season))
      } catch (error) {
        console.log('[v0] League table unavailable:', league.slug, error)
        tables.set(league.slug, EMPTY_TABLE)
      }
    }),
  )

  const tasks = LEAGUES.flatMap((league) =>
    dateKeys.map((dateKey) => ({ league, dateKey })),
  )

  const nested = await mapWithConcurrency(tasks, 8, async ({ league, dateKey }) => {
    try {
      return await fetchScoreboard(league, dateKey, tables.get(league.slug) || EMPTY_TABLE)
    } catch (error) {
      console.log('[v0] Scoreboard unavailable:', league.slug, dateKey, error)
      return []
    }
  })

  const byId = new Map<string, Fixture>()
  for (const fixture of nested.flat()) byId.set(fixture.id, fixture)

  const leagueOrder = new Map(LEAGUES.map((league, index) => [league.slug, index]))
  return [...byId.values()].sort((a, b) => {
    const byDate = new Date(a.date).getTime() - new Date(b.date).getTime()
    if (byDate !== 0) return byDate
    const leagueDiff =
      (leagueOrder.get(a.leagueSlug) ?? 99) - (leagueOrder.get(b.leagueSlug) ?? 99)
    if (leagueDiff !== 0) return leagueDiff
    return a.eventId.localeCompare(b.eventId)
  })
}

export async function fetchPlayerWatch(
  leagueSlug: string,
  teamId: string,
): Promise<PlayerWatch[]> {
  const squad = await getSquad(leagueSlug, teamId)
  return squadToPlayerWatch(squad)
}

export type TeamScheduleEvent = {
  id: string
  date: string
  state: FixtureStatus
  homeAway: 'home' | 'away'
  teamScore: number | null
  opponentScore: number | null
  opponentAbbr: string
  opponentName: string
}

type EspnScheduleScore = number | string | { value?: number; displayValue?: string }

type EspnScheduleResponse = {
  events?: {
    id?: string
    date?: string
    competitions?: {
      status?: { type?: { state?: string } }
      competitors?: {
        id?: string
        homeAway?: string
        score?: EspnScheduleScore
        team?: { id?: string; abbreviation?: string; displayName?: string }
      }[]
    }[]
  }[]
}

function scheduleScore(score: EspnScheduleScore | undefined): number | null {
  if (score == null) return null
  if (typeof score === 'number') return Number.isFinite(score) ? score : null
  if (typeof score === 'string') {
    const parsed = Number(score)
    return Number.isFinite(parsed) && score !== '' ? parsed : null
  }
  return typeof score.value === 'number' ? score.value : null
}

const scheduleCache = new Map<string, { value: TeamScheduleEvent[]; expiresAt: number }>()
const scheduleInFlight = new Map<string, Promise<TeamScheduleEvent[]>>()
const SCHEDULE_TTL_MS = 240_000

export async function fetchTeamSchedule(
  leagueSlug: string,
  teamId: string,
  season: number,
): Promise<TeamScheduleEvent[]> {
  const key = `${leagueSlug}:${teamId}:${season}`
  const cached = scheduleCache.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.value

  const pending = scheduleInFlight.get(key)
  if (pending) return pending

  const request = (async () => {
    const url = `${API_ROOT}/site/v2/sports/soccer/${leagueSlug}/teams/${teamId}/schedule?season=${season}`
    const data = await fetchJson<EspnScheduleResponse>(url)
    const events: TeamScheduleEvent[] = []
    for (const event of data.events ?? []) {
      const competition = event.competitions?.[0]
      if (!event.id || !event.date || !competition?.competitors?.length) continue
      const teamSide = competition.competitors.find(
        (competitor) => (competitor.team?.id || competitor.id) === teamId,
      )
      if (!teamSide) continue
      const opponent = competition.competitors.find((competitor) => competitor !== teamSide)
      const state = competition.status?.type?.state
      events.push({
        id: event.id,
        date: event.date,
        state: state === 'in' ? 'in' : state === 'post' ? 'post' : 'pre',
        homeAway: teamSide.homeAway === 'away' ? 'away' : 'home',
        teamScore: scheduleScore(teamSide.score),
        opponentScore: scheduleScore(opponent?.score),
        opponentAbbr: opponent?.team?.abbreviation || '',
        opponentName: opponent?.team?.displayName || '',
      })
    }
    return events
  })()
    .then((value) => {
      scheduleCache.set(key, { value, expiresAt: Date.now() + SCHEDULE_TTL_MS })
      return value
    })
    .finally(() => {
      scheduleInFlight.delete(key)
    })

  scheduleInFlight.set(key, request)
  return request
}
