import { mapWithConcurrency } from './async'
import {
  fetchLeagueTable,
  fetchTeamSchedule,
  seasonYearForDateKey,
  type TeamScheduleEvent,
} from './espn'
import { clamp, dateKeyInTimeZone } from './format'
import { LEAGUE_BY_SLUG } from './leagues'
import { squadAverageRating } from './ratings'
import { getSquad } from './squad'
import type {
  LeagueStandings,
  StandingRow,
  StandingSplit,
  StandingZone,
  StandingZoneTone,
} from './types'

const STANDINGS_TTL_MS = 180_000

type ZoneRule = {
  promotion?: number
  champions?: number
  europa?: number
  conference?: number
  playoff?: { from: number; to: number; label: string }
  relegationFrom?: number
}

// Competition places per league. Positions not listed are mid-table.
const ZONE_RULES: Record<string, ZoneRule> = {
  'eng.1': { champions: 4, europa: 1, conference: 1, relegationFrom: 18 },
  'eng.2': {
    promotion: 2,
    playoff: { from: 3, to: 6, label: 'Promotion play-offs' },
    relegationFrom: 22,
  },
  'esp.1': { champions: 4, europa: 1, conference: 1, relegationFrom: 18 },
  'ita.1': { champions: 4, europa: 1, conference: 1, relegationFrom: 18 },
  'ger.1': {
    champions: 4,
    europa: 1,
    conference: 1,
    playoff: { from: 16, to: 16, label: 'Relegation play-off' },
    relegationFrom: 17,
  },
  'fra.1': { champions: 3, europa: 2, conference: 1, relegationFrom: 17 },
  'por.1': { champions: 3, europa: 1, conference: 1, relegationFrom: 17 },
}

function buildZones(leagueSlug: string, teamCount: number): StandingZone[] {
  const rule = ZONE_RULES[leagueSlug] ?? {}
  const zones: StandingZone[] = []
  let cursor = 1

  const push = (key: string, label: string, tone: StandingZoneTone, size: number) => {
    if (size <= 0 || cursor > teamCount) return
    const to = Math.min(teamCount, cursor + size - 1)
    zones.push({ key, label, tone, from: cursor, to })
    cursor = to + 1
  }

  if (rule.promotion) push('promotion', 'Promotion', 'promo', rule.promotion)
  if (rule.champions) push('champions', 'Champions League', 'cl', rule.champions)
  if (rule.europa) push('europa', 'Europa League', 'el', rule.europa)
  if (rule.conference) push('conference', 'Conference League', 'conf', rule.conference)

  if (rule.playoff && rule.playoff.from <= teamCount) {
    const to = Math.min(teamCount, rule.playoff.to)
    zones.push({
      key: 'playoff',
      label: rule.playoff.label,
      tone: 'playoff',
      from: rule.playoff.from,
      to,
    })
    cursor = to + 1
  }

  if (rule.relegationFrom && rule.relegationFrom <= teamCount) {
    zones.push({
      key: 'relegation',
      label: 'Relegation',
      tone: 'rel',
      from: rule.relegationFrom,
      to: teamCount,
    })
  }

  return zones.sort((a, b) => a.from - b.from)
}

function summarize(events: TeamScheduleEvent[]): StandingSplit | null {
  if (!events.length) return null
  let wins = 0
  let draws = 0
  let losses = 0
  let gf = 0
  let ga = 0
  const form: ('W' | 'D' | 'L')[] = []

  for (const event of [...events].sort((a, b) => a.date.localeCompare(b.date))) {
    if (event.teamScore == null || event.opponentScore == null) continue
    gf += event.teamScore
    ga += event.opponentScore
    if (event.teamScore > event.opponentScore) {
      wins += 1
      form.push('W')
    } else if (event.teamScore === event.opponentScore) {
      draws += 1
      form.push('D')
    } else {
      losses += 1
      form.push('L')
    }
  }

  const played = wins + draws + losses
  if (!played) return null
  const points = wins * 3 + draws
  return {
    played,
    wins,
    draws,
    losses,
    gf,
    ga,
    gd: gf - ga,
    points,
    ppg: Number((points / played).toFixed(2)),
    form: form.slice(-5).join(''),
  }
}

function resultsRating(split: StandingSplit): number {
  const gdPerGame = split.gd / Math.max(1, split.played)
  return Number(clamp(6.1 + split.ppg * 0.26 + gdPerGame * 0.05, 5.9, 8.1).toFixed(2))
}

function seasonLabel(season: number): string {
  return `${String(season).slice(2)}/${String(season + 1).slice(2)}`
}

const standingsCache = new Map<string, { value: LeagueStandings; expiresAt: number }>()
const standingsInFlight = new Map<string, Promise<LeagueStandings | null>>()

export async function getLeagueStandings(
  leagueSlug: string,
): Promise<LeagueStandings | null> {
  if (!LEAGUE_BY_SLUG[leagueSlug]) return null
  const cached = standingsCache.get(leagueSlug)
  if (cached && cached.expiresAt > Date.now()) return cached.value

  const pending = standingsInFlight.get(leagueSlug)
  if (pending) return pending

  const request = loadStandings(leagueSlug)
    .then((value) => {
      if (value) {
        standingsCache.set(leagueSlug, {
          value,
          expiresAt: Date.now() + STANDINGS_TTL_MS,
        })
      }
      return value
    })
    .catch((error) => {
      console.log('[v0] Standings unavailable:', leagueSlug, error)
      return null
    })
    .finally(() => {
      standingsInFlight.delete(leagueSlug)
    })

  standingsInFlight.set(leagueSlug, request)
  return request
}

async function loadStandings(leagueSlug: string): Promise<LeagueStandings | null> {
  const league = LEAGUE_BY_SLUG[leagueSlug]
  if (!league) return null

  const todayKey = dateKeyInTimeZone()
  const season = seasonYearForDateKey(todayKey)
  const table = await fetchLeagueTable(league, season)
  if (!table.teams.length) return null

  const teamIds = table.teams.map((team) => team.id)
  const [schedules, squads] = await Promise.all([
    mapWithConcurrency(teamIds, 8, (teamId) =>
      fetchTeamSchedule(leagueSlug, teamId, season).catch(
        () => [] as TeamScheduleEvent[],
      ),
    ),
    mapWithConcurrency(teamIds, 8, (teamId) =>
      getSquad(leagueSlug, teamId).catch(() => []),
    ),
  ])

  const rows: StandingRow[] = table.teams.map((team, index) => {
    const completed = schedules[index].filter((event) => event.state === 'post')
    const all = summarize(completed)
    const home = summarize(completed.filter((event) => event.homeAway === 'home'))
    const away = summarize(completed.filter((event) => event.homeAway === 'away'))

    const fallbackAll: StandingSplit = {
      played: team.played,
      wins: team.wins,
      draws: team.draws,
      losses: team.losses,
      gf: team.gf,
      ga: team.ga,
      gd: team.gd,
      points: team.points,
      ppg: Number((team.points / Math.max(1, team.played)).toFixed(2)),
      form: team.form || '',
    }
    const overall =
      all && all.played >= Math.max(1, team.played - 1) ? all : fallbackAll
    const rating = squadAverageRating(squads[index]) ?? resultsRating(overall)

    return {
      teamId: team.id,
      name: team.name,
      shortName: team.shortName,
      abbr: team.abbreviation,
      logo: team.logo,
      rank: 0,
      avgRating: rating,
      all: overall,
      home: home && home.played > 0 ? home : null,
      away: away && away.played > 0 ? away : null,
    }
  })

  rows.sort(
    (a, b) =>
      b.all.points - a.all.points ||
      b.all.gd - a.all.gd ||
      b.all.gf - a.all.gf ||
      a.name.localeCompare(b.name),
  )
  rows.forEach((row, index) => {
    row.rank = index + 1
  })

  return {
    leagueSlug,
    leagueName: league.shortName,
    leagueCountry: league.country,
    leagueCode: league.countryCode,
    seasonYear: season,
    seasonLabel: seasonLabel(season),
    updatedAt: new Date().toISOString(),
    rows,
    zones: buildZones(leagueSlug, rows.length),
  }
}
