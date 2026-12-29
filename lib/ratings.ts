import { clamp } from './format'

export type PositionGroup = 'GK' | 'DEF' | 'MID' | 'FWD'

export type RatingTone = 'high' | 'mid' | 'low'

export type PlayerStatLine = {
  appearances: number
  goals: number
  assists: number
  shots: number
  shotsOnTarget: number
  saves: number
  goalsConceded: number
  yellowCards: number
  redCards: number
}

export const EMPTY_STAT_LINE: PlayerStatLine = {
  appearances: 0,
  goals: 0,
  assists: 0,
  shots: 0,
  shotsOnTarget: 0,
  saves: 0,
  goalsConceded: 0,
  yellowCards: 0,
  redCards: 0,
}

export function positionGroup(code: string): PositionGroup {
  const c = (code || '').toUpperCase().trim()
  if (c === 'G' || c === 'GK') return 'GK'
  if (c === 'D' || /^(CD|CB|LB|RB|LWB|RWB|SW|DF)(-|$)/.test(c)) return 'DEF'
  if (/^(DM|CM|LM|RM|AM|WM|CDM|CAM|CM|MF|M)(-|$)/.test(c)) return 'MID'
  if (/^(F|ST|CF|SS|LW|RW|FW|W)(-|$)/.test(c)) return 'FWD'
  return 'MID'
}

export function sideRank(code: string): number {
  const c = (code || '').toUpperCase()
  if (c.startsWith('L') || /-L$/.test(c)) return 0
  if (c.startsWith('R') || /-R$/.test(c)) return 2
  return 1
}

// Deeper midfield roles are placed in the earlier midfield rows of a formation
// (the holding pair of a 4-2-3-1) before the attacking line is filled.
export function midfieldDepth(code: string): number {
  const c = (code || '').toUpperCase()
  if (/^(DM|CDM)/.test(c)) return 0
  if (/^(AM|CAM)/.test(c)) return 2
  return 1
}

export function parseFormation(value: string | null | undefined): number[] | null {
  if (!value) return null
  const parts = value
    .trim()
    .split('-')
    .map((part) => Number(part))
  if (parts.length < 2 || parts.length > 5) return null
  if (parts.some((part) => !Number.isInteger(part) || part < 1 || part > 6)) return null
  if (parts.reduce((sum, part) => sum + part, 0) !== 10) return null
  return parts
}

export function formationGroups(rows: number): PositionGroup[] {
  if (rows <= 1) return ['FWD']
  if (rows === 2) return ['DEF', 'FWD']
  return [
    'DEF',
    ...Array.from({ length: rows - 2 }, () => 'MID' as const),
    'FWD',
  ]
}

// A 10-point form rating built from season output only. Calibrated so a
// regular starter lands around 6.6-7.4, a strong season clears 7.0 and an
// elite return tops out near 9.
export function formRating(
  stats: PlayerStatLine,
  group: PositionGroup,
): number | null {
  if (!stats.appearances || stats.appearances < 1) return null
  const apps = Math.min(stats.appearances, 24)

  let rating = 6.34 + apps * 0.022
  rating += stats.goals * 0.085
  rating += stats.assists * 0.065

  if (group === 'GK') {
    const savesPerGame = stats.saves / stats.appearances
    const concededPerGame = stats.goalsConceded / stats.appearances
    rating += Math.min(0.7, savesPerGame * 0.16)
    rating += clamp(1.3 - concededPerGame, -0.35, 0.45) * 0.25
  } else {
    const shotsOnTargetPerGame = stats.shotsOnTarget / stats.appearances
    const shotsPerGame = stats.shots / stats.appearances
    rating += Math.min(0.38, shotsOnTargetPerGame * 0.22)
    rating += Math.min(0.22, shotsPerGame * 0.05)
  }

  rating -= stats.redCards * 0.22
  rating -= Math.max(0, stats.yellowCards - 6) * 0.015

  return Number(clamp(rating, 5.2, 9.1).toFixed(2))
}

export function ratingTone(rating: number): RatingTone {
  if (rating >= 7) return 'high'
  if (rating >= 6.5) return 'mid'
  return 'low'
}

export const RATING_TONE_LABEL: Record<RatingTone, string> = {
  high: 'Strong',
  mid: 'Steady',
  low: 'Quiet',
}

// Appearance-weighted squad mean: regular starters carry the number, fringe
// players barely move it.
export function squadAverageRating(
  players: { rating: number | null; appearances: number }[],
): number | null {
  const eligible = players.filter(
    (player) => player.rating != null && player.appearances > 0,
  )
  if (!eligible.length) return null

  const regulars = eligible.filter((player) => player.appearances >= 5)
  const pool = regulars.length >= 8 ? regulars : eligible

  let weighted = 0
  let weight = 0
  for (const player of pool) {
    const rating = player.rating as number
    weighted += rating * player.appearances
    weight += player.appearances
  }
  if (!weight) return null
  return Number((weighted / weight).toFixed(2))
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}
