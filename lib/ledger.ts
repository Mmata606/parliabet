import { cache } from 'react'
import { fetchFixtureWindow } from './espn'
import { getMatchweek } from './feed'
import { addDaysKey, fairOdds } from './format'
import { buildPrediction } from './model'
import type {
  EnrichedFixture,
  Fixture,
  LedgerBet,
  LedgerData,
  LedgerRole,
  LedgerSplit,
  Pick,
  PickSettlement,
} from './types'

const HISTORY_DAYS = 6
const STAKE = 1

function settlePick(
  settle: PickSettlement | undefined,
  home: number,
  away: number,
): boolean {
  if (!settle) return false
  switch (settle.market) {
    case 'result':
      if (settle.side === 'home') return home > away
      if (settle.side === 'away') return away > home
      return home === away
    case 'btts':
      return home > 0 && away > 0
    case 'over15':
      return home + away >= 2
    case 'under35':
      return home + away <= 3
    case 'winToNil':
      return settle.side === 'home'
        ? home > away && away === 0
        : away > home && home === 0
    case 'teamOver15':
      return settle.side === 'home' ? home >= 2 : away >= 2
    case 'noDraw':
      return home !== away
  }
}

const TRACKED_PICKS: { role: LedgerRole; pick: (fixture: EnrichedFixture) => Pick }[] = [
  { role: 'banker', pick: (fixture) => fixture.prediction.banker },
  { role: 'plus1', pick: (fixture) => fixture.prediction.plusOne },
]

function toBet(fixture: EnrichedFixture, role: LedgerRole, pick: Pick): LedgerBet {
  const completed =
    fixture.status === 'post' &&
    fixture.homeScore !== null &&
    fixture.awayScore !== null
  const odds = fairOdds(pick.probability)
  const won = completed
    ? settlePick(pick.settle, fixture.homeScore as number, fixture.awayScore as number)
    : null

  return {
    id: `${fixture.id}:${role}`,
    fixtureId: fixture.id,
    role,
    market: pick.market,
    selection: pick.label,
    selectionShort: pick.shortLabel,
    probability: pick.probability,
    fairOdds: odds,
    settled: completed,
    won,
    profit: won === null ? null : won ? Number((odds - STAKE).toFixed(2)) : -STAKE,
    date: fixture.date,
    dateKey: fixture.dateKey,
    leagueSlug: fixture.leagueSlug,
    leagueShortName: fixture.leagueShortName,
    leagueCode: fixture.leagueCode,
    homeName: fixture.home.name,
    homeShort: fixture.home.shortName,
    homeLogo: fixture.home.logo,
    awayName: fixture.away.name,
    awayShort: fixture.away.shortName,
    awayLogo: fixture.away.logo,
    homeScore: fixture.homeScore,
    awayScore: fixture.awayScore,
    status: fixture.status,
    statusDetail: fixture.statusDetail,
    progress: fixture.progress,
  }
}

function betsForFixture(fixture: EnrichedFixture): LedgerBet[] {
  return TRACKED_PICKS.map(({ role, pick }) => toBet(fixture, role, pick(fixture)))
}

function splitOf(bets: LedgerBet[]): LedgerSplit {
  const graded = bets.filter((bet) => bet.settled)
  const count = graded.length
  const won = graded.filter((bet) => bet.won).length
  const expected = graded.reduce((sum, bet) => sum + bet.probability, 0)
  const units = graded.reduce((sum, bet) => sum + (bet.profit ?? 0), 0)

  return {
    count,
    won,
    lost: count - won,
    hitRate: count ? won / count : 0,
    expected: count ? expected / count : 0,
    units: Number(units.toFixed(2)),
    roi: count ? Number((units / count).toFixed(4)) : 0,
  }
}

function byKickoffAsc(a: LedgerBet, b: LedgerBet) {
  return (
    a.date.localeCompare(b.date) ||
    a.role.localeCompare(b.role) ||
    a.id.localeCompare(b.id)
  )
}

function byKickoffDesc(a: LedgerBet, b: LedgerBet) {
  return (
    b.date.localeCompare(a.date) ||
    a.role.localeCompare(b.role) ||
    a.id.localeCompare(b.id)
  )
}

function isCompleted(fixture: Fixture): boolean {
  return (
    fixture.status === 'post' &&
    fixture.homeScore !== null &&
    fixture.awayScore !== null
  )
}

export const getLedger = cache(async (): Promise<LedgerData> => {
  const matchweek = await getMatchweek()
  const currentIds = new Set(matchweek.fixtures.map((fixture) => fixture.id))

  let historyMode: LedgerData['historyMode'] = 'live'
  let historyFixtures: Fixture[] = []
  try {
    historyFixtures = await fetchFixtureWindow(
      addDaysKey(matchweek.todayKey, -HISTORY_DAYS),
      HISTORY_DAYS,
    )
  } catch (error) {
    historyMode = 'unavailable'
    console.log('[v0] Ledger history window unavailable:', error)
  }

  const settledHistory: EnrichedFixture[] = historyFixtures
    .filter((fixture) => !currentIds.has(fixture.id) && isCompleted(fixture))
    .map((fixture) => ({ ...fixture, prediction: buildPrediction(fixture) }))

  const settledToday = matchweek.fixtures.filter(isCompleted)
  const upcoming = matchweek.fixtures.filter((fixture) => fixture.status !== 'post')

  const open = upcoming.flatMap(betsForFixture).sort(byKickoffAsc)
  const settled = [...settledToday, ...settledHistory]
    .flatMap(betsForFixture)
    .sort(byKickoffDesc)

  return {
    generatedAt: matchweek.generatedAt,
    todayKey: matchweek.todayKey,
    dataMode: matchweek.dataMode,
    historyMode,
    open,
    settled,
    summary: {
      all: splitOf(settled),
      banker: splitOf(settled.filter((bet) => bet.role === 'banker')),
      plus1: splitOf(settled.filter((bet) => bet.role === 'plus1')),
    },
  }
})
