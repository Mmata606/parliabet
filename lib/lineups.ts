import { fetchTeamSchedule, seasonYearForDateKey, type TeamScheduleEvent } from './espn'
import { dateKeyInTimeZone, formatShortDate } from './format'
import {
  formationGroups,
  midfieldDepth,
  parseFormation,
  positionGroup,
  sideRank,
  type PositionGroup,
} from './ratings'
import { getSquad, type SquadPlayer } from './squad'
import type { FixtureStatus, LineupPlayer, TeamLineup } from './types'

const API_ROOT = 'https://site.api.espn.com/apis'
const LINEUP_TTL_MS = 120_000
const FETCH_HEADERS = {
  Accept: 'application/json',
  'User-Agent': 'Mozilla/5.0 (compatible; Parliabet/1.0; football data reader)',
}

const POSITION_LABELS: Record<string, string> = {
  G: 'Goalkeeper',
  GK: 'Goalkeeper',
  D: 'Defender',
  CD: 'Centre-back',
  CB: 'Centre-back',
  'CD-L': 'Left centre-back',
  'CD-R': 'Right centre-back',
  LB: 'Left-back',
  RB: 'Right-back',
  LWB: 'Left wing-back',
  RWB: 'Right wing-back',
  M: 'Midfielder',
  DM: 'Defensive midfield',
  CDM: 'Defensive midfield',
  CM: 'Central midfield',
  'CM-L': 'Left central midfield',
  'CM-R': 'Right central midfield',
  LM: 'Left midfield',
  RM: 'Right midfield',
  AM: 'Attacking midfield',
  CAM: 'Attacking midfield',
  'AM-L': 'Left attacking midfield',
  'AM-R': 'Right attacking midfield',
  F: 'Forward',
  ST: 'Striker',
  CF: 'Centre-forward',
  SS: 'Second striker',
  LW: 'Left winger',
  RW: 'Right winger',
}

const GROUP_LABELS: Record<PositionGroup, string> = {
  GK: 'Goalkeeper',
  DEF: 'Defender',
  MID: 'Midfielder',
  FWD: 'Forward',
}

function positionLabel(code: string, group: PositionGroup): string {
  return POSITION_LABELS[code.toUpperCase()] || GROUP_LABELS[group]
}

type EspnMatchRosterEntry = {
  starter?: boolean
  jersey?: string
  athlete?: {
    id?: string
    displayName?: string
    fullName?: string
    shortName?: string
  }
  position?: { abbreviation?: string; name?: string; displayName?: string }
}

type EspnMatchSummary = {
  rosters?: {
    team?: { id?: string }
    formation?: string
    roster?: EspnMatchRosterEntry[]
  }[]
}

type RawMatchLineup = {
  formation: string
  entries: EspnMatchRosterEntry[]
}

async function fetchMatchLineup(
  leagueSlug: string,
  eventId: string,
  teamId: string,
): Promise<RawMatchLineup | null> {
  const url = `${API_ROOT}/site/v2/sports/soccer/${leagueSlug}/summary?event=${eventId}`
  const response = await fetch(url, {
    headers: FETCH_HEADERS,
    next: { revalidate: 120 },
  })
  if (!response.ok) return null
  const data = (await response.json()) as EspnMatchSummary
  const roster = data.rosters?.find((item) => item.team?.id === teamId)
  if (!roster?.roster?.length) return null
  const starters = roster.roster.filter((entry) => entry.starter)
  if (starters.length < 10) return null
  return { formation: roster.formation || '', entries: roster.roster }
}

function toLineupPlayer(
  entry: EspnMatchRosterEntry,
  squadById: Map<string, SquadPlayer>,
  fallbackLabel = 'Player',
): LineupPlayer | null {
  const athlete = entry.athlete
  if (!athlete?.id) return null
  const squad = squadById.get(athlete.id)
  const entryCode = (entry.position?.abbreviation || '').toUpperCase()
  const positionCode =
    entryCode && entryCode !== 'SUB'
      ? entryCode
      : squad?.positionCode || entryCode
  const group = positionGroup(positionCode)
  const name = athlete.displayName || athlete.fullName || squad?.name || fallbackLabel
  return {
    id: athlete.id,
    name,
    shortName: athlete.shortName || squad?.shortName || name,
    jersey: entry.jersey || squad?.jersey || '',
    positionCode,
    positionName: positionLabel(positionCode, group),
    group,
    rating: squad?.rating ?? null,
    appearances: squad?.appearances ?? 0,
    goals: squad?.goals ?? 0,
    assists: squad?.assists ?? 0,
    shots: squad?.shots ?? 0,
    age: squad?.age ?? null,
    nationality: squad?.nationality ?? '',
  }
}

function fromSquadPlayer(player: SquadPlayer): LineupPlayer {
  return {
    id: player.id,
    name: player.name,
    shortName: player.shortName,
    jersey: player.jersey,
    positionCode: player.positionCode,
    positionName: positionLabel(player.positionCode, player.group),
    group: player.group,
    rating: player.rating,
    appearances: player.appearances,
    goals: player.goals,
    assists: player.assists,
    shots: player.shots,
    age: player.age,
    nationality: player.nationality,
  }
}

function ratingOf(player: LineupPlayer): number {
  return player.rating ?? 0
}

// Fills each formation row (defence → midfield → attack) from the matching
// position pool, left to right, then sorts the row for the pitch.
export function arrangeRows(formation: string, players: LineupPlayer[]): LineupPlayer[][] {
  const counts = parseFormation(formation) ?? [4, 3, 3]
  const groups = formationGroups(counts.length)
  const pools: Record<'DEF' | 'MID' | 'FWD', LineupPlayer[]> = {
    DEF: [],
    MID: [],
    FWD: [],
  }

  for (const player of players) {
    const key = player.group === 'GK' ? 'MID' : player.group
    pools[key].push(player)
  }

  pools.DEF.sort(
    (a, b) => sideRank(a.positionCode) - sideRank(b.positionCode) || ratingOf(b) - ratingOf(a),
  )
  pools.MID.sort(
    (a, b) =>
      midfieldDepth(a.positionCode) - midfieldDepth(b.positionCode) ||
      sideRank(a.positionCode) - sideRank(b.positionCode) ||
      ratingOf(b) - ratingOf(a),
  )
  pools.FWD.sort(
    (a, b) => sideRank(a.positionCode) - sideRank(b.positionCode) || ratingOf(b) - ratingOf(a),
  )

  const rows: LineupPlayer[][] = counts.map(() => [])

  counts.forEach((count, index) => {
    const group = groups[index]
    if (group === 'GK') return
    const pool = pools[group]
    while (rows[index].length < count && pool.length > 0) {
      rows[index].push(pool.shift() as LineupPlayer)
    }
  })

  const fallbackOrder: ('MID' | 'FWD' | 'DEF')[] = ['MID', 'FWD', 'DEF']
  counts.forEach((count, index) => {
    while (rows[index].length < count) {
      const pool = fallbackOrder.map((key) => pools[key]).find((list) => list.length > 0)
      if (!pool) return
      rows[index].push(pool.shift() as LineupPlayer)
    }
  })

  return rows.map((row) =>
    row.sort(
      (a, b) => sideRank(a.positionCode) - sideRank(b.positionCode) || ratingOf(b) - ratingOf(a),
    ),
  )
}

function buildFromEntries(
  raw: RawMatchLineup,
  squadById: Map<string, SquadPlayer>,
  source: 'confirmed' | 'last',
): { formation: string; goalkeeper: LineupPlayer | null; rows: LineupPlayer[][]; bench: LineupPlayer[] } | null {
  const starters = raw.entries
    .filter((entry) => entry.starter)
    .map((entry) => toLineupPlayer(entry, squadById))
    .filter((player): player is LineupPlayer => player !== null)

  const goalkeeper = starters.find((player) => player.group === 'GK') ?? null
  const outfield = starters.filter((player) => player !== goalkeeper)
  if (outfield.length < 10) return null

  const formation = parseFormation(raw.formation) ? raw.formation.trim() : '4-3-3'
  const rows = arrangeRows(formation, outfield)
  const bench = raw.entries
    .filter((entry) => !entry.starter)
    .map((entry) => toLineupPlayer(entry, squadById))
    .filter((player): player is LineupPlayer => player !== null)
    .slice(0, 9)

  return { formation, goalkeeper, rows, bench }
}

function buildProjected(squad: SquadPlayer[]): {
  formation: string
  goalkeeper: LineupPlayer | null
  rows: LineupPlayer[][]
} | null {
  const formation = '4-3-3'
  const counts = parseFormation(formation) as number[]
  const keepers = squad
    .filter((player) => player.group === 'GK')
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.appearances - a.appearances)
  const outfield = squad
    .filter((player) => player.group !== 'GK')
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.appearances - a.appearances)

  if (outfield.length < 7) return null

  const needs: Record<'DEF' | 'MID' | 'FWD', number> = { DEF: 4, MID: 3, FWD: 3 }
  const chosen: SquadPlayer[] = []
  const used = new Set<string>()

  for (const group of ['DEF', 'MID', 'FWD'] as const) {
    for (const player of outfield) {
      if (chosen.length >= 10) break
      if (player.group !== group || used.has(player.id)) continue
      if (needs[group] <= 0) break
      chosen.push(player)
      used.add(player.id)
      needs[group] -= 1
    }
  }

  for (const player of outfield) {
    if (chosen.length >= 10) break
    if (used.has(player.id)) continue
    chosen.push(player)
    used.add(player.id)
  }

  const rows = arrangeRows(
    formation,
    chosen.map((player) => fromSquadPlayer(player)),
  )

  return {
    formation: counts.join('-'),
    goalkeeper: keepers[0] ? fromSquadPlayer(keepers[0]) : null,
    rows,
  }
}

function lastUsedNote(event: TeamScheduleEvent): string {
  const score =
    event.teamScore != null && event.opponentScore != null
      ? `${event.teamScore}-${event.opponentScore} v ${event.opponentAbbr || 'opposition'}`
      : event.opponentAbbr || 'last match'
  return `${score} · ${formatShortDate(dateKeyInTimeZone(event.date))}`
}

const lineupCache = new Map<string, { value: TeamLineup | null; expiresAt: number }>()
const lineupInFlight = new Map<string, Promise<TeamLineup | null>>()

export async function getTeamLineup(input: {
  leagueSlug: string
  teamId: string
  eventId: string
  status: FixtureStatus
  todayKey?: string
}): Promise<TeamLineup | null> {
  const { leagueSlug, teamId, eventId, status } = input
  const todayKey = input.todayKey ?? dateKeyInTimeZone()
  const key = `${leagueSlug}:${teamId}:${eventId}:${status}`
  const cached = lineupCache.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.value

  const pending = lineupInFlight.get(key)
  if (pending) return pending

  const request = loadTeamLineup({ leagueSlug, teamId, eventId, status, todayKey })
    .then((value) => {
      lineupCache.set(key, { value, expiresAt: Date.now() + LINEUP_TTL_MS })
      return value
    })
    .catch((error) => {
      console.log('[v0] Lineup unavailable:', key, error)
      return null
    })
    .finally(() => {
      lineupInFlight.delete(key)
    })

  lineupInFlight.set(key, request)
  return request
}

async function loadTeamLineup(input: {
  leagueSlug: string
  teamId: string
  eventId: string
  status: FixtureStatus
  todayKey: string
}): Promise<TeamLineup | null> {
  const { leagueSlug, teamId, eventId, status, todayKey } = input
  const season = seasonYearForDateKey(todayKey)

  const [squad, schedule] = await Promise.all([
    getSquad(leagueSlug, teamId).catch(() => [] as SquadPlayer[]),
    fetchTeamSchedule(leagueSlug, teamId, season).catch(() => [] as TeamScheduleEvent[]),
  ])
  const squadById = new Map(squad.map((player) => [player.id, player]))
  const nowMs = Date.now()

  const completed = schedule
    .filter(
      (event) =>
        event.state === 'post' &&
        event.id !== eventId &&
        new Date(event.date).getTime() <= nowMs,
    )
    .sort((a, b) => b.date.localeCompare(a.date))
  const lastMatch = completed[0]

  const fromMatch = async (
    targetEventId: string,
    source: 'confirmed' | 'last',
  ): Promise<TeamLineup | null> => {
    const raw = await fetchMatchLineup(leagueSlug, targetEventId, teamId).catch(() => null)
    if (!raw) return null
    const built = buildFromEntries(raw, squadById, source)
    if (!built) return null
    return {
      teamId,
      formation: built.formation,
      goalkeeper: built.goalkeeper,
      rows: built.rows,
      bench: built.bench,
      source,
      sourceLabel:
        source === 'confirmed'
          ? status === 'post'
            ? 'Starting XI'
            : 'Confirmed XI'
          : `Last XI · ${lastMatch ? lastUsedNote(lastMatch) : 'most recent match'}`,
      sourceNote:
        source === 'confirmed'
          ? 'Team sheet taken from the match feed.'
          : 'Formation and XI taken from the team’s most recent completed match. Ratings come from season output.',
    }
  }

  if (status === 'post' || status === 'in') {
    const confirmed = await fromMatch(eventId, 'confirmed')
    if (confirmed) return confirmed
  }
  if (lastMatch) {
    const previous = await fromMatch(lastMatch.id, 'last')
    if (previous) return previous
  }

  const projected = buildProjected(squad)
  if (!projected) return null

  return {
    teamId,
    formation: projected.formation,
    goalkeeper: projected.goalkeeper,
    rows: projected.rows,
    bench: [],
    source: 'projected',
    sourceLabel: `Projected XI · ${projected.formation}`,
    sourceNote:
      'No completed team sheet was available, so the XI is projected from the highest-rated players in the squad.',
  }
}
