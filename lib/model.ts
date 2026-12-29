import { clamp, fairOdds, ordinal, pct } from './format'
import type {
  Fixture,
  GoalForecast,
  MarketGroup,
  MarketRow,
  Pick,
  PickSide,
  Prediction,
  TeamMetrics,
  TeamStats,
} from './types'

export const MODEL_VERSION = 'PBL 2.4'
export const BTTS_THRESHOLD = 0.56

const RHO = -0.06
const MAX_GOALS = 10
const HOME_BOOST = 1.08
const AWAY_BOOST = 0.94
const FIRST_HALF_SHARE = 0.44

const LOG_FACTORIALS = Array.from({ length: MAX_GOALS + 2 }, (_, index) => {
  let total = 0
  for (let value = 2; value <= index; value += 1) total += Math.log(value)
  return total
})

function poissonPmf(goals: number, lambda: number): number {
  if (goals < 0 || !Number.isFinite(lambda) || lambda <= 0) return goals === 0 ? 1 : 0
  return Math.exp(-lambda + goals * Math.log(lambda) - LOG_FACTORIALS[goals])
}

function scoreMatrix(
  homeXg: number,
  awayXg: number,
  rho: number,
  maxGoals = MAX_GOALS,
): number[][] {
  const matrix = Array.from({ length: maxGoals + 1 }, () =>
    Array<number>(maxGoals + 1).fill(0),
  )
  let total = 0

  for (let home = 0; home <= maxGoals; home += 1) {
    for (let away = 0; away <= maxGoals; away += 1) {
      let probability = poissonPmf(home, homeXg) * poissonPmf(away, awayXg)
      if (rho !== 0) {
        if (home === 0 && away === 0) probability *= 1 - homeXg * awayXg * rho
        else if (home === 0 && away === 1) probability *= 1 + homeXg * rho
        else if (home === 1 && away === 0) probability *= 1 + awayXg * rho
        else if (home === 1 && away === 1) probability *= 1 - rho
      }
      matrix[home][away] = probability
      total += probability
    }
  }

  for (let home = 0; home <= maxGoals; home += 1) {
    for (let away = 0; away <= maxGoals; away += 1) {
      matrix[home][away] /= total
    }
  }

  return matrix
}

function formSummary(form: string): { pointsFive: number; rate: number } {
  const results = form.toUpperCase().replace(/[^WDL]/g, '').slice(0, 5)
  if (!results.length) return { pointsFive: 7.5, rate: 0.5 }
  let points = 0
  for (const result of results) {
    if (result === 'W') points += 3
    else if (result === 'D') points += 1
  }
  const pointsFive = (points / results.length) * 5
  return { pointsFive, rate: points / (results.length * 3) }
}

function pressureLabel(rank: number, leagueSize: number) {
  const bottomCutoff = Math.max(3, leagueSize - 5)
  if (rank > bottomCutoff) return 'Survival pressure'
  if (rank <= 3) return 'Title pace'
  if (rank <= 6) return 'European chase'
  return 'Mid-table'
}

export function modelTeam(team: TeamStats): TeamMetrics {
  const base = clamp(team.leagueAvgGoals || 1.36, 1.05, 1.75)
  const played = Math.max(1, team.played)
  const attackRatio = ((team.gf + 0.45 * base) / (played + 0.45)) / base
  const leakRatio = ((team.ga + 0.45 * base) / (played + 0.45)) / base
  const ppg = team.points / played
  const quality = clamp(ppg / 1.55, 0.55, 1.35)

  const rawAttack = 0.68 * attackRatio + 0.32 * quality
  const rawLeak = 0.68 * leakRatio + 0.32 * (2 - quality)

  // Damp the raw ratios before they reach the goal model. Straight rate ratios
  // make elite attacks against bottom-six defences produce unrealistic 3+ xG gaps.
  const attackStrength = Math.pow(clamp(rawAttack + 0.06, 0.35, 1.7), 0.68)
  const defenceLeakiness = Math.pow(clamp(rawLeak + 0.06, 0.35, 1.7), 0.68)

  const { pointsFive, rate } = formSummary(team.form)
  const formEdge = (rate - 0.5) * 0.08

  const leagueSize = team.leagueSize || 20
  const rank = team.rank || Math.ceil(leagueSize / 2)
  const bottomCutoff = Math.max(3, leagueSize - 5)
  let urgency: number
  if (rank > bottomCutoff) urgency = 68 + (15 - pointsFive) * 1.6
  else if (rank <= 3) urgency = 54 + (15 - pointsFive) * 0.9
  else if (rank <= 6) urgency = 48 + (15 - pointsFive) * 1.0
  else urgency = 40 + (11 - pointsFive) * 1.35
  urgency = Math.round(clamp(urgency, 20, 95))
  const urgencyEdge = ((urgency - 50) / 100) * 0.05

  const attackRating = Math.round(
    clamp(
      50 + (rawAttack - 1) * 68 + formEdge * 70 + (urgency - 50) * 0.12,
      32,
      96,
    ),
  )
  const defenceRating = Math.round(
    clamp(
      50 + (1 - rawLeak) * 68 + formEdge * 55 + (urgency - 50) * 0.08,
      32,
      96,
    ),
  )
  const overallRating = Math.round(attackRating * 0.55 + defenceRating * 0.45)

  return {
    attackStrength,
    defenceLeakiness,
    attackRating,
    defenceRating,
    overallRating,
    formPoints: Math.round(pointsFive),
    formRate: rate,
    formEdge,
    urgency,
    urgencyEdge,
    pressureLabel: pressureLabel(rank, leagueSize),
  }
}

function makeRow(
  group: MarketGroup,
  label: string,
  probability: number,
): MarketRow {
  return { group, label, probability, fairOdds: fairOdds(probability) }
}

function resultLabel(team: TeamStats, side: PickSide): Pick {
  if (side === 'draw') {
    return {
      market: '1X2',
      group: 'Result',
      label: 'Draw',
      shortLabel: 'Draw',
      probability: 0,
      side,
      settle: { market: 'result', side },
    }
  }
  return {
    market: '1X2',
    group: 'Result',
    label: `${team.shortName} win`,
    shortLabel: `${team.shortName} win`,
    probability: 0,
    side,
    settle: { market: 'result', side },
  }
}

export function buildPrediction(fixture: Fixture): Prediction {
  const { home, away } = fixture
  const homeMetrics = modelTeam(home)
  const awayMetrics = modelTeam(away)
  const base = clamp((home.leagueAvgGoals + away.leagueAvgGoals) / 2 || 1.36, 1.05, 1.75)

  const homeXg = clamp(
    base *
      homeMetrics.attackStrength *
      awayMetrics.defenceLeakiness *
      HOME_BOOST *
      (1 + homeMetrics.formEdge) *
      (1 + homeMetrics.urgencyEdge),
    0.42,
    2.9,
  )
  const awayXg = clamp(
    base *
      awayMetrics.attackStrength *
      homeMetrics.defenceLeakiness *
      AWAY_BOOST *
      (1 + awayMetrics.formEdge) *
      (1 + awayMetrics.urgencyEdge),
    0.42,
    2.9,
  )

  const matrix = scoreMatrix(homeXg, awayXg, RHO)
  const homeMarginal = Array<number>(MAX_GOALS + 1).fill(0)
  const awayMarginal = Array<number>(MAX_GOALS + 1).fill(0)
  const totalBuckets = Array<number>(6).fill(0)

  let homeWin = 0
  let draw = 0
  let awayWin = 0
  let btts = 0
  let over15 = 0
  let over25 = 0
  let over35 = 0
  let homeWinToNil = 0
  let awayWinToNil = 0
  let homeCleanSheet = 0
  let awayCleanSheet = 0
  let band01 = 0
  let band23 = 0
  let band4Plus = 0
  const scorelines: { home: number; away: number; probability: number }[] = []

  for (let h = 0; h <= MAX_GOALS; h += 1) {
    for (let a = 0; a <= MAX_GOALS; a += 1) {
      const probability = matrix[h][a]
      const total = h + a
      homeMarginal[h] += probability
      awayMarginal[a] += probability
      scorelines.push({ home: h, away: a, probability: probability })

      if (h > a) homeWin += probability
      else if (h === a) draw += probability
      else awayWin += probability
      if (h > 0 && a > 0) btts += probability
      if (total >= 2) over15 += probability
      if (total >= 3) over25 += probability
      if (total >= 4) over35 += probability
      if (h > a && a === 0) homeWinToNil += probability
      if (a > h && h === 0) awayWinToNil += probability
      if (a === 0) homeCleanSheet += probability
      if (h === 0) awayCleanSheet += probability
      if (total <= 1) band01 += probability
      else if (total <= 3) band23 += probability
      else band4Plus += probability

      totalBuckets[Math.min(total, 5)] += probability
    }
  }

  scorelines.sort((a, b) => b.probability - a.probability)

  const halfHomeXg = homeXg * FIRST_HALF_SHARE
  const halfAwayXg = awayXg * FIRST_HALF_SHARE
  const firstHalf = scoreMatrix(halfHomeXg, halfAwayXg, -0.03, 6)
  let htHome = 0
  let htDraw = 0
  let htAway = 0
  let firstHalfOver15 = 0
  for (let h = 0; h < firstHalf.length; h += 1) {
    for (let a = 0; a < firstHalf[h].length; a += 1) {
      const probability = firstHalf[h][a]
      if (h > a) htHome += probability
      else if (h === a) htDraw += probability
      else htAway += probability
      if (h + a >= 2) firstHalfOver15 += probability
    }
  }
  const htOver05 = 1 - firstHalf[0][0]
  const htOver15 = firstHalfOver15

  const distWithTail = (marginal: number[]) => {
    const head = marginal.slice(0, 6)
    const tail = Math.max(0, 1 - head.reduce((sum, value) => sum + value, 0))
    return [...head, tail]
  }

  const bands = [
    { label: '0–1', probability: band01 },
    { label: '2–3', probability: band23 },
    { label: '4+', probability: band4Plus },
  ].sort((a, b) => b.probability - a.probability)
  const goalBand = bands[0]

  const topScorelines = scorelines.slice(0, 5)
  const predictedHome = topScorelines[0].home
  const predictedAway = topScorelines[0].away

  const goals: GoalForecast = {
    homeXg: Number(homeXg.toFixed(2)),
    awayXg: Number(awayXg.toFixed(2)),
    totalXg: Number((homeXg + awayXg).toFixed(2)),
    homeGoalsDist: distWithTail(homeMarginal),
    awayGoalsDist: distWithTail(awayMarginal),
    totalGoalsDist: ['0', '1', '2', '3', '4', '5+'].map((label, index) => ({
      label,
      probability: totalBuckets[index],
    })),
    topScorelines,
    bttsProb: btts,
    over25,
    under25: 1 - over25,
    goalBand: goalBand.label,
    goalBandProb: goalBand.probability,
    predictedHome,
    predictedAway,
    modeConfidence: topScorelines[0].probability,
  }

  const homeSide = resultLabel(home, 'home')
  homeSide.probability = homeWin
  const drawSide = resultLabel(away, 'draw')
  drawSide.probability = draw
  const awaySide = resultLabel(away, 'away')
  awaySide.probability = awayWin

  const straightOptions = [homeSide, drawSide, awaySide].sort(
    (a, b) => b.probability - a.probability,
  )
  const leaning = straightOptions[0]
  const banker = leaning

  const bttsNo = 1 - btts
  const under35 = 1 - over35
  const dnbHome = homeWin + draw > 0 ? homeWin / (1 - draw) : 0
  const dnbAway = awayWin + draw > 0 ? awayWin / (1 - draw) : 0
  const homeOver15 = 1 - (homeMarginal[0] + homeMarginal[1])
  const awayOver15 = 1 - (awayMarginal[0] + awayMarginal[1])
  const homeToScore = 1 - homeMarginal[0]
  const awayToScore = 1 - awayMarginal[0]

  let plusOne: Pick
  let plusOneRule: 'btts' | 'fallback'

  if (btts >= BTTS_THRESHOLD) {
    plusOne = {
      market: 'BTTS',
      group: 'Goals',
      label: 'Both teams to score — Yes',
      shortLabel: 'BTTS · Yes',
      probability: btts,
      settle: { market: 'btts' },
    }
    plusOneRule = 'btts'
  } else {
    plusOneRule = 'fallback'
    const favorite =
      leaning.side === 'home' ? home : leaning.side === 'away' ? away : null
    const candidates: Pick[] = [
      {
        market: 'Over/Under',
        group: 'Goals',
        label: 'Over 1.5 goals',
        shortLabel: 'Over 1.5',
        probability: over15,
        settle: { market: 'over15' },
      },
      {
        market: 'Over/Under',
        group: 'Goals',
        label: 'Under 3.5 goals',
        shortLabel: 'Under 3.5',
        probability: under35,
        settle: { market: 'under35' },
      },
    ]

    if (favorite) {
      const favoriteSide: PickSide = leaning.side === 'home' ? 'home' : 'away'
      candidates.push(
        {
          market: 'Win to nil',
          group: 'Goals',
          label: `${favorite.shortName} win to nil`,
          shortLabel: `${favorite.shortName} win to nil`,
          probability: favoriteSide === 'home' ? homeWinToNil : awayWinToNil,
          side: favoriteSide,
          settle: { market: 'winToNil', side: favoriteSide },
        },
        {
          market: 'Team goals',
          group: 'Goals',
          label: `${favorite.shortName} over 1.5 goals`,
          shortLabel: `${favorite.shortName} 2+ goals`,
          probability: favoriteSide === 'home' ? homeOver15 : awayOver15,
          side: favoriteSide,
          settle: { market: 'teamOver15', side: favoriteSide },
        },
      )
    } else {
      candidates.push({
        market: 'Double chance',
        group: 'Result',
        label: 'Either team to win',
        shortLabel: 'No draw',
        probability: homeWin + awayWin,
        settle: { market: 'noDraw' },
      })
    }

    plusOne = candidates.sort((a, b) => b.probability - a.probability)[0]
  }

  const markets: MarketRow[] = [
    makeRow('Result', `${home.shortName} win`, homeWin),
    makeRow('Result', 'Draw', draw),
    makeRow('Result', `${away.shortName} win`, awayWin),
    makeRow('Result', `Double chance — ${home.shortName} or draw`, homeWin + draw),
    makeRow('Result', 'Double chance — either team', homeWin + awayWin),
    makeRow('Result', `Double chance — ${away.shortName} or draw`, awayWin + draw),
    makeRow('Result', `${home.shortName} draw no bet`, dnbHome),
    makeRow('Result', `${away.shortName} draw no bet`, dnbAway),
    makeRow('Goals', 'Over 1.5 goals', over15),
    makeRow('Goals', 'Over 2.5 goals', over25),
    makeRow('Goals', 'Over 3.5 goals', over35),
    makeRow('Goals', 'Both teams to score — Yes', btts),
    makeRow('Goals', 'Both teams to score — No', bttsNo),
    makeRow('Goals', `${home.shortName} over 1.5 goals`, homeOver15),
    makeRow('Goals', `${away.shortName} over 1.5 goals`, awayOver15),
    makeRow('Goals', `${home.shortName} win to nil`, homeWinToNil),
    makeRow('Goals', `${away.shortName} win to nil`, awayWinToNil),
    makeRow('First half', `${home.shortName} lead at half-time`, htHome),
    makeRow('First half', 'Level at half-time', htDraw),
    makeRow('First half', `${away.shortName} lead at half-time`, htAway),
    makeRow('First half', 'Over 0.5 first-half goals', htOver05),
    makeRow('First half', 'Over 1.5 first-half goals', htOver15),
    ...topScorelines.slice(0, 3).map((score) =>
      makeRow('Scoreline', `${score.home}–${score.away}`, score.probability),
    ),
  ].map((row) => {
    if (row.group === banker.group && row.label === banker.label) {
      return { ...row, highlight: 'banker' as const }
    }
    if (row.group === plusOne.group && row.label === plusOne.label) {
      return { ...row, highlight: 'plus1' as const }
    }
    return row
  })

  const favoriteTeam =
    leaning.side === 'home' ? home : leaning.side === 'away' ? away : away
  const underdogTeam = leaning.side === 'home' ? away : home
  const favoriteMetrics = leaning.side === 'home' ? homeMetrics : awayMetrics
  const underdogMetrics = leaning.side === 'home' ? awayMetrics : homeMetrics
  const favoriteIsHome = leaning.side === 'home'
  const venue = fixture.venue || favoriteTeam.name
  const favGf = (favoriteTeam.gf / Math.max(1, favoriteTeam.played)).toFixed(2)
  const dogGa = (underdogTeam.ga / Math.max(1, underdogTeam.played)).toFixed(2)
  const dogGf = (underdogTeam.gf / Math.max(1, underdogTeam.played)).toFixed(2)

  const opener =
    leaning.side === 'draw'
      ? `No side separates clearly at ${venue}. ${home.shortName} sit ${ordinal(home.rank)} on ${home.points} points from ${home.played} games, while ${away.shortName} are ${ordinal(away.rank)} on ${away.points}.`
      : `${favoriteTeam.shortName} carry the model's result edge at ${venue}. They sit ${ordinal(favoriteTeam.rank)} on ${favoriteTeam.points} points from ${favoriteTeam.played} games, while ${underdogTeam.shortName} are ${ordinal(underdogTeam.rank)} on ${underdogTeam.points}. ${favoriteTeam.shortName} score ${favGf} per game; ${underdogTeam.shortName} concede ${dogGa} and score ${dogGf}.`

  const pressureGap = Math.abs(homeMetrics.urgency - awayMetrics.urgency)
  const higherPressureHome = homeMetrics.urgency >= awayMetrics.urgency
  const pressureSentence =
    pressureGap >= 10
      ? `The pressure index leans toward ${higherPressureHome ? home.shortName : away.shortName} (${higherPressureHome ? homeMetrics.urgency : awayMetrics.urgency} vs ${higherPressureHome ? awayMetrics.urgency : homeMetrics.urgency}): ${(higherPressureHome ? homeMetrics : awayMetrics).pressureLabel.toLowerCase()} adds a small urgency nudge to expected goals.`
      : `The pressure indices are close (${homeMetrics.urgency} vs ${awayMetrics.urgency}), so table urgency is not a major swing factor.`

  const tactical = `Expected goals: ${home.shortName} ${homeXg.toFixed(2)} — ${away.shortName} ${awayXg.toFixed(2)}, a ${(homeXg + awayXg).toFixed(2)}-goal match. ${home.shortName}'s attack grades ${homeMetrics.attackRating}/100 with defence at ${homeMetrics.defenceRating}/100; ${away.shortName} grade ${awayMetrics.attackRating} and ${awayMetrics.defenceRating}. ${pressureSentence}`

  const goalsParagraph = `The straight-result split is ${home.shortName} ${pct(homeWin)}, draw ${pct(draw)}, ${away.shortName} ${pct(awayWin)}. The most likely score is ${predictedHome}–${predictedAway} (${pct(topScorelines[0].probability)}). Total goals centre on ${goalBand.label} (${pct(goalBand.probability)}): Over 2.5 is ${pct(over25)}, Over 3.5 is ${pct(over35)}, and both teams to score is ${pct(btts)}.`

  const plusOneParagraph =
    plusOneRule === 'btts'
      ? `The Plus 1 rule checks both teams to score first. At ${pct(btts)} it clears the ${pct(BTTS_THRESHOLD)} threshold, so the add-on is ${plusOne.label} (${pct(plusOne.probability)}). The banker stays the straight result; the Plus 1 is a separate second angle.`
      : `The Plus 1 rule checks both teams to score first. At ${pct(btts)} it sits below the ${pct(BTTS_THRESHOLD)} threshold, so the add-on shifts to the strongest secondary angle: ${plusOne.label} (${pct(plusOne.probability)}). The banker stays the straight result.`

  const riskNotes: string[] = [
    'Pre-lineup read: confirmed team sheets, injuries, red cards and weather are not priced.',
  ]
  if (favoriteMetrics.formPoints <= 5) {
    riskNotes.push(
      `${favoriteTeam.shortName} have taken only ${favoriteMetrics.formPoints} points from their last five (equivalent over five games), so the form floor is soft.`,
    )
  }
  if (!favoriteIsHome && homeMetrics.urgency >= 72) {
    riskNotes.push(
      `${home.shortName} carry a pressure index of ${homeMetrics.urgency} and get a small home urgency bump.`,
    )
  }
  if (homeXg + awayXg >= 3) {
    riskNotes.push(
      `A ${(homeXg + awayXg).toFixed(2)} goal expectation makes the game more open — and the result more volatile.`,
    )
  }
  if (Math.abs(homeMetrics.overallRating - awayMetrics.overallRating) <= 5) {
    riskNotes.push(
      `The overall ratings are close (${homeMetrics.overallRating} vs ${awayMetrics.overallRating}), so the edge is thinner than the headline pick suggests.`,
    )
  }
  riskNotes.push('No model can guarantee a football result. Treat every price as a probability.')

  const headline =
    leaning.side === 'draw'
      ? `No clear side — ${goalBand.label} goals is the central read`
      : `${favoriteTeam.shortName} carry the result edge — ${goalBand.label} goals is the central goal read`

  const confidence = banker.probability

  return {
    id: fixture.id,
    homeWin,
    draw,
    awayWin,
    doubleChance: {
      homeOrDraw: homeWin + draw,
      homeOrAway: homeWin + awayWin,
      awayOrDraw: awayWin + draw,
    },
    dnbHome,
    dnbAway,
    btts,
    bttsNo,
    over15,
    over25,
    over35,
    under25: 1 - over25,
    under35,
    homeToScore,
    awayToScore,
    homeWinToNil,
    awayWinToNil,
    homeCleanSheet,
    awayCleanSheet,
    homeOver15,
    awayOver15,
    htHome,
    htDraw,
    htAway,
    htOver05,
    htOver15,
    homeMetrics,
    awayMetrics,
    banker,
    plusOne,
    plusOneRule,
    bttsThreshold: BTTS_THRESHOLD,
    leaning,
    headline,
    summary: [opener, tactical, goalsParagraph, plusOneParagraph],
    riskNotes,
    markets,
    goals,
    confidence,
    riskLabel: confidence >= 0.62 ? 'Lower' : confidence >= 0.5 ? 'Medium' : 'Higher',
    version: MODEL_VERSION,
  }
}
