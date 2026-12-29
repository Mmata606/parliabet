import { mapWithConcurrency } from './async'
import {
  EMPTY_STAT_LINE,
  formRating,
  positionGroup,
  type PlayerStatLine,
  type PositionGroup,
} from './ratings'
import type { PlayerWatch } from './types'

const API_ROOT = 'https://site.api.espn.com/apis'
const SQUAD_TTL_MS = 240_000
const FETCH_HEADERS = {
  Accept: 'application/json',
  'User-Agent': 'Mozilla/5.0 (compatible; Parliabet/1.0; football data reader)',
}

type EspnStat = { name?: string; value?: number }

type EspnRosterAthlete = {
  id?: string
  displayName?: string
  fullName?: string
  shortName?: string
  jersey?: string
  age?: number
  citizenship?: string
  position?: { abbreviation?: string; displayName?: string; name?: string }
  statistics?: {
    splits?: { categories?: { stats?: EspnStat[] }[] }
  }
}

type EspnTeamRosterResponse = {
  athletes?: EspnRosterAthlete[]
}

export type SquadPlayer = {
  id: string
  name: string
  shortName: string
  jersey: string
  positionCode: string
  positionName: string
  group: PositionGroup
  age: number | null
  nationality: string
  appearances: number
  goals: number
  assists: number
  shots: number
  shotsOnTarget: number
  saves: number
  goalsConceded: number
  rating: number | null
}

function shortLabel(athlete: EspnRosterAthlete): string {
  if (athlete.shortName) return athlete.shortName
  const full = athlete.displayName || athlete.fullName || 'Player'
  const parts = full.split(' ')
  if (parts.length < 2) return full
  return `${parts[0][0]}. ${parts.slice(1).join(' ')}`
}

function readStatLine(athlete: EspnRosterAthlete): PlayerStatLine {
  const flat: Record<string, number> = {}
  for (const category of athlete.statistics?.splits?.categories ?? []) {
    for (const stat of category.stats ?? []) {
      if (stat.name && typeof stat.value === 'number') flat[stat.name] = stat.value
    }
  }
  return {
    ...EMPTY_STAT_LINE,
    appearances: flat.appearances ?? 0,
    goals: flat.totalGoals ?? 0,
    assists: flat.goalAssists ?? 0,
    shots: flat.totalShots ?? 0,
    shotsOnTarget: flat.shotsOnTarget ?? 0,
    saves: flat.saves ?? 0,
    goalsConceded: flat.goalsConceded ?? 0,
    yellowCards: flat.yellowCards ?? 0,
    redCards: flat.redCards ?? 0,
  }
}

async function loadSquad(leagueSlug: string, teamId: string): Promise<SquadPlayer[]> {
  const url = `${API_ROOT}/site/v2/sports/soccer/${leagueSlug}/teams/${teamId}/roster`
  const response = await fetch(url, {
    headers: FETCH_HEADERS,
    next: { revalidate: 300 },
  })
  if (!response.ok) {
    throw new Error(`Squad request failed (${response.status}) for ${leagueSlug}/${teamId}`)
  }
  const data = (await response.json()) as EspnTeamRosterResponse
  return (data.athletes ?? [])
    .map((athlete) => {
      if (!athlete.id) return null
      const positionCode = athlete.position?.abbreviation || ''
      const group = positionGroup(positionCode)
      const stats = readStatLine(athlete)
      return {
        id: athlete.id,
        name: athlete.displayName || athlete.fullName || 'Player',
        shortName: shortLabel(athlete),
        jersey: athlete.jersey || '',
        positionCode,
        positionName: athlete.position?.displayName || athlete.position?.name || 'Player',
        group,
        age: typeof athlete.age === 'number' ? athlete.age : null,
        nationality: athlete.citizenship || '',
        appearances: stats.appearances,
        goals: stats.goals,
        assists: stats.assists,
        shots: stats.shots,
        shotsOnTarget: stats.shotsOnTarget,
        saves: stats.saves,
        goalsConceded: stats.goalsConceded,
        rating: formRating(stats, group),
      } satisfies SquadPlayer
    })
    .filter((player): player is SquadPlayer => player !== null)
}

const squadCache = new Map<string, { value: SquadPlayer[]; expiresAt: number }>()
const squadInFlight = new Map<string, Promise<SquadPlayer[]>>()

export async function getSquad(
  leagueSlug: string,
  teamId: string,
): Promise<SquadPlayer[]> {
  const key = `${leagueSlug}:${teamId}`
  const cached = squadCache.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.value

  const pending = squadInFlight.get(key)
  if (pending) return pending

  const request = loadSquad(leagueSlug, teamId)
    .then((value) => {
      squadCache.set(key, { value, expiresAt: Date.now() + SQUAD_TTL_MS })
      return value
    })
    .catch((error) => {
      console.log('[v0] Squad unavailable:', key, error)
      return [] as SquadPlayer[]
    })
    .finally(() => {
      squadInFlight.delete(key)
    })

  squadInFlight.set(key, request)
  return request
}

export function getSquads(
  leagueSlug: string,
  teamIds: string[],
): Promise<SquadPlayer[][]> {
  return mapWithConcurrency(teamIds, 8, (teamId) => getSquad(leagueSlug, teamId))
}

export function squadToPlayerWatch(players: SquadPlayer[]): PlayerWatch[] {
  return players
    .filter((player) => player.rating != null && player.appearances > 0)
    .sort((a, b) => {
      const ratingDiff = (b.rating as number) - (a.rating as number)
      if (ratingDiff !== 0) return ratingDiff
      return b.goals - a.goals || b.assists - a.assists
    })
    .slice(0, 4)
    .map((player) => ({
      id: player.id,
      name: player.name,
      position: player.positionCode,
      jersey: player.jersey,
      appearances: player.appearances,
      goals: player.goals,
      assists: player.assists,
      impact: player.rating as number,
    }))
}
