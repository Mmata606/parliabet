import { EloIndicator, ELO_START } from './elo'
import { FormIndicator } from './form'
import { GoalStrengthIndicator, ATTACK_DEFENCE_START, HOME_AVG_START, AWAY_AVG_START } from './goal-strength'
import { DEFAULT_ELO_WEIGHT, predictMatch } from './predict'
import { RestIndicator } from './rest'
import { sastDateKey } from './time'
import {
  outcomeOf,
  type Indicator,
  type IndicatorSnapshot,
  type MatchAnalysis,
  type MatchResult,
  type TeamHistoryPoint,
  type TeamStrength,
} from './types'

export * from './types'
export * from './elo'
export * from './goal-strength'
export * from './form'
export * from './rest'
export * from './poisson'
export * from './predict'
export * from './time'

export function createDefaultIndicators() {
  const elo = new EloIndicator()
  const goalStrength = new GoalStrengthIndicator()
  const form = new FormIndicator()
  const rest = new RestIndicator()
  return { elo, goalStrength, form, rest, all: [elo, goalStrength, form, rest] as Indicator[] }
}

export type RunEngineOptions = {
  indicators?: Indicator[]
  eloWeight?: number
}

export type EngineResult = {
  analyses: MatchAnalysis[]
  history: Record<string, TeamHistoryPoint[]>
}

function sortByKickoff(matches: MatchResult[]): MatchResult[] {
  return [...matches].sort((a, b) => {
    const diff = new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime()
    if (diff !== 0) return diff
    return String(a.id).localeCompare(String(b.id))
  })
}

/**
 * Replays finished matches in chronological order.
 *
 * Leakage guard: matches are grouped by Africa/Johannesburg calendar day.
 * Every prediction for a day is computed from the state BEFORE that day's
 * results are applied; indicators are only updated once the whole day has
 * been predicted.
 */
export function runEngine(matches: MatchResult[], options: RunEngineOptions = {}): EngineResult {
  const fallback = createDefaultIndicators()
  const indicators = options.indicators ?? fallback.all
  const find = <T>(key: string, backup: Indicator<T>): Indicator<T> =>
    (indicators.find((indicator) => indicator.key === key) as Indicator<T> | undefined) ?? backup

  const elo = find<number>('elo', fallback.elo)
  const goalStrength = find<TeamStrength>('goal-strength', fallback.goalStrength)
  const form = find<number | null>('form', fallback.form)
  const rest = find<number | null>('rest', fallback.rest)
  const eloWeight = options.eloWeight ?? DEFAULT_ELO_WEIGHT

  const sorted = sortByKickoff(matches)
  const days: Array<{ dateKey: string; matches: MatchResult[] }> = []
  for (const match of sorted) {
    const dateKey = sastDateKey(match.kickoff)
    const current = days[days.length - 1]
    if (current && current.dateKey === dateKey) current.matches.push(match)
    else days.push({ dateKey, matches: [match] })
  }

  const history: Record<string, TeamHistoryPoint[]> = {}
  const analyses: MatchAnalysis[] = []

  for (const day of days) {
    const pending = day.matches.map((match) => {
      const kickoffDate = new Date(match.kickoff)
      const homeStrength = goalStrength.value(match.homeTeam, kickoffDate)
      const awayStrength = goalStrength.value(match.awayTeam, kickoffDate)
      const averages = goalStrength as Partial<GoalStrengthIndicator>
      const homeAvg = averages.leagueHomeAvg ?? HOME_AVG_START
      const awayAvg = averages.leagueAwayAvg ?? AWAY_AVG_START

      const snapshot: IndicatorSnapshot = {
        elo: {
          home: elo.value(match.homeTeam, kickoffDate) ?? ELO_START,
          away: elo.value(match.awayTeam, kickoffDate) ?? ELO_START,
        },
        goalStrength: {
          home: homeStrength ?? { attack: ATTACK_DEFENCE_START, defence: ATTACK_DEFENCE_START },
          away: awayStrength ?? { attack: ATTACK_DEFENCE_START, defence: ATTACK_DEFENCE_START },
          leagueHomeAvg: homeAvg,
          leagueAwayAvg: awayAvg,
        },
        form: {
          home: form.value(match.homeTeam, kickoffDate) ?? null,
          away: form.value(match.awayTeam, kickoffDate) ?? null,
        },
        rest: {
          home: rest.value(match.homeTeam, kickoffDate) ?? null,
          away: rest.value(match.awayTeam, kickoffDate) ?? null,
        },
      }

      const prediction = predictMatch({
        eloHome: snapshot.elo.home,
        eloAway: snapshot.elo.away,
        home: snapshot.goalStrength.home,
        away: snapshot.goalStrength.away,
        homeAvg: snapshot.goalStrength.leagueHomeAvg,
        awayAvg: snapshot.goalStrength.leagueAwayAvg,
        eloWeight,
      })

      const analysis: MatchAnalysis = {
        match,
        snapshot,
        prediction,
        outcome: outcomeOf(match.homeGoals, match.awayGoals),
      }
      return analysis
    })

    // All predictions for the day are locked in before any result is applied.
    analyses.push(...pending)

    for (const analysis of pending) {
      if (analysis.outcome === null) continue
      for (const indicator of indicators) indicator.update(analysis.match)

      const { match, snapshot } = analysis
      const outcome = analysis.outcome
      const point = (side: 'home' | 'away'): TeamHistoryPoint => {
        const isHome = side === 'home'
        const team = isHome ? match.homeTeam : match.awayTeam
        const opponent = isHome ? match.awayTeam : match.homeTeam
        const goalsFor = isHome ? match.homeGoals : match.awayGoals
        const goalsAgainst = isHome ? match.awayGoals : match.homeGoals
        const strength = goalStrength.value(team, new Date(match.kickoff)) ?? {
          attack: ATTACK_DEFENCE_START,
          defence: ATTACK_DEFENCE_START,
        }
        const result: TeamHistoryPoint['result'] =
          outcome === 'draw' ? 'D' : outcome === side ? 'W' : 'L'
        return {
          date: day.dateKey,
          matchId: match.id,
          opponent,
          venue: side,
          result,
          goalsFor: goalsFor ?? 0,
          goalsAgainst: goalsAgainst ?? 0,
          elo: elo.value(team, new Date(match.kickoff)) ?? ELO_START,
          attack: strength.attack,
          defence: strength.defence,
          form: form.value(team, new Date(match.kickoff)) ?? null,
          rest: snapshot.rest[side],
        }
      }

      for (const side of ['home', 'away'] as const) {
        const team = side === 'home' ? match.homeTeam : match.awayTeam
        const list = history[team] ?? []
        list.push(point(side))
        history[team] = list
      }
    }
  }

  return { analyses, history }
}
