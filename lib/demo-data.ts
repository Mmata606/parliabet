import { kickoffAtSast, sastDateKey } from '@/lib/engine/time'

/**
 * Clearly labelled synthetic pre-season data so the board has something to show
 * before real results are imported. Never presented as real match results.
 */
export const DEMO_LEAGUE_NAME = 'DEMO — Sample League'

export const DEMO_TEAMS = [
  'Kopje United',
  'Vaal City',
  'Karoo Rovers',
  'Amajuba FC',
  'Cederberg Athletic',
  'Highveld Wanderers',
  'Baobab Stars',
  'Drakensberg FC',
  'Sandveld Pirates',
  'Golden Reef FC',
] as const

export type DemoFixture = {
  date: string
  kickoff: string
  homeTeam: string
  awayTeam: string
  homeGoals: number | null
  awayGoals: number | null
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function poissonSample(rand: () => number, lambda: number): number {
  const limit = Math.exp(-lambda)
  let goals = 0
  let product = rand()
  while (product > limit && goals < 12) {
    goals++
    product *= rand()
  }
  return goals
}

// Synthetic club profiles used only to generate believable DEMO scorelines.
const ATTACK = [1.28, 1.16, 1.04, 0.94, 0.9, 1.02, 0.84, 1.1, 0.78, 0.98]
const DEFENCE_WEAKNESS = [0.84, 0.94, 1.0, 1.1, 1.06, 0.96, 1.18, 0.9, 1.14, 1.02]

const PLAYED_ROUNDS = 14
const UPCOMING_ROUNDS = 2
const FIRST_ROUND = '2026-09-19'

function addDays(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Round-robin pairings via the circle method; returns [homeIndex, awayIndex] per tie. */
function roundPairings(round: number): Array<[number, number]> {
  const n = DEMO_TEAMS.length
  const fixed = 0
  const rotating = Array.from({ length: n - 1 }, (_, i) => i + 1)
  const half = n / 2
  const scheduleHalf = Math.floor(round / (n - 1))
  const shift = round % (n - 1)
  const rotation = rotating.map((_, i) => rotating[(i + shift) % (n - 1)])

  const pairs: Array<[number, number]> = [[fixed, rotation[0]]]
  for (let i = 1; i < half; i++) {
    pairs.push([rotation[i], rotation[n - 1 - i]])
  }

  return pairs.map(([a, b]) => {
    const swap = (round % 2 === 1) !== (scheduleHalf === 1)
    return swap ? [b, a] : [a, b]
  })
}

export function buildDemoFixtures(): DemoFixture[] {
  const rand = mulberry32(20260101)
  const fixtures: DemoFixture[] = []
  const kickoffHours = [15, 15, 15, 17, 20]

  for (let round = 0; round < PLAYED_ROUNDS + UPCOMING_ROUNDS; round++) {
    const isUpcoming = round >= PLAYED_ROUNDS
    // A short mid-season break separates played rounds from the upcoming card.
    const weekOffset = isUpcoming ? round + 1 : round
    const date = addDays(FIRST_ROUND, weekOffset * 7)

    roundPairings(round).forEach(([home, away], tie) => {
      const kickoff = kickoffAtSast(date, kickoffHours[tie % kickoffHours.length])
      let homeGoals: number | null = null
      let awayGoals: number | null = null
      if (!isUpcoming) {
        const lambdaHome = 1.45 * ATTACK[home] * DEFENCE_WEAKNESS[away]
        const lambdaAway = 1.1 * ATTACK[away] * DEFENCE_WEAKNESS[home]
        homeGoals = poissonSample(rand, lambdaHome)
        awayGoals = poissonSample(rand, lambdaAway)
      }
      fixtures.push({
        date: sastDateKey(kickoff),
        kickoff: kickoff.toISOString(),
        homeTeam: DEMO_TEAMS[home],
        awayTeam: DEMO_TEAMS[away],
        homeGoals,
        awayGoals,
      })
    })
  }

  return fixtures
}
