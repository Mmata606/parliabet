export type FixtureStatus = 'pre' | 'in' | 'post'

export type TeamStats = {
  id: string
  name: string
  shortName: string
  abbreviation: string
  logo: string
  rank: number
  leagueSize: number
  played: number
  wins: number
  draws: number
  losses: number
  points: number
  gf: number
  ga: number
  gd: number
  form: string
  leagueSlug: string
  leagueName: string
  leagueAvgGoals: number
}

export type Fixture = {
  id: string
  eventId: string
  leagueSlug: string
  leagueName: string
  leagueShortName: string
  leagueCountry: string
  leagueCode: string
  date: string
  dateKey: string
  venue: string
  city: string
  broadcast: string
  status: FixtureStatus
  statusDetail: string
  progress: string
  home: TeamStats
  away: TeamStats
  homeScore: number | null
  awayScore: number | null
  oddsLabel: string | null
  oddsTotal: number | null
}

export type PickSide = 'home' | 'draw' | 'away'

export type MarketGroup = 'Result' | 'Goals' | 'First half' | 'Scoreline'

export type PickSettlement =
  | { market: 'result'; side: PickSide }
  | { market: 'btts' }
  | { market: 'over15' }
  | { market: 'under35' }
  | { market: 'winToNil'; side: PickSide }
  | { market: 'teamOver15'; side: PickSide }
  | { market: 'noDraw' }

export type Pick = {
  market: string
  group: MarketGroup
  label: string
  shortLabel: string
  probability: number
  side?: PickSide
  settle?: PickSettlement
}

export type MarketRow = {
  group: MarketGroup
  label: string
  probability: number
  fairOdds: number
  highlight?: 'banker' | 'plus1'
}

export type TeamMetrics = {
  attackStrength: number
  defenceLeakiness: number
  attackRating: number
  defenceRating: number
  overallRating: number
  formPoints: number
  formRate: number
  formEdge: number
  urgency: number
  urgencyEdge: number
  pressureLabel: string
}

export type GoalForecast = {
  homeXg: number
  awayXg: number
  totalXg: number
  homeGoalsDist: number[]
  awayGoalsDist: number[]
  totalGoalsDist: { label: string; probability: number }[]
  topScorelines: { home: number; away: number; probability: number }[]
  bttsProb: number
  over25: number
  under25: number
  goalBand: string
  goalBandProb: number
  predictedHome: number
  predictedAway: number
  modeConfidence: number
}

export type Prediction = {
  id: string
  homeWin: number
  draw: number
  awayWin: number
  doubleChance: {
    homeOrDraw: number
    homeOrAway: number
    awayOrDraw: number
  }
  dnbHome: number
  dnbAway: number
  btts: number
  bttsNo: number
  over15: number
  over25: number
  over35: number
  under25: number
  under35: number
  homeToScore: number
  awayToScore: number
  homeWinToNil: number
  awayWinToNil: number
  homeCleanSheet: number
  awayCleanSheet: number
  homeOver15: number
  awayOver15: number
  htHome: number
  htDraw: number
  htAway: number
  htOver05: number
  htOver15: number
  homeMetrics: TeamMetrics
  awayMetrics: TeamMetrics
  banker: Pick
  plusOne: Pick
  plusOneRule: 'btts' | 'fallback'
  bttsThreshold: number
  leaning: Pick
  headline: string
  summary: string[]
  riskNotes: string[]
  markets: MarketRow[]
  goals: GoalForecast
  confidence: number
  riskLabel: 'Lower' | 'Medium' | 'Higher'
  version: string
}

export type InsiderItem = {
  id: string
  title: string
  source: string
  url: string
  publishedAt: string
  timeLabel: string
  tag: string
  score?: number
  coverage?: number
}

export type EnrichedFixture = Fixture & {
  prediction: Prediction
}

export type Matchweek = {
  generatedAt: string
  todayKey: string
  defaultDateKey: string
  dates: { key: string; label: string; shortLabel: string; count: number; isToday: boolean }[]
  leagues: {
    slug: string
    name: string
    shortName: string
    country: string
    countryCode: string
    count: number
  }[]
  fixtures: EnrichedFixture[]
  topPickId: string
  plusOneIds: string[]
  insiderWire: InsiderItem[]
  dataMode: 'live' | 'snapshot'
  dataNote: string
}

export type BoardTeam = {
  name: string
  shortName: string
  logo: string
  form: string
}

export type BoardFixture = {
  id: string
  dateKey: string
  date: string
  leagueSlug: string
  leagueShortName: string
  leagueCode: string
  leagueCountry: string
  venue: string
  status: FixtureStatus
  statusDetail: string
  progress: string
  home: BoardTeam
  away: BoardTeam
  homeScore: number | null
  awayScore: number | null
  homeWin: number
  draw: number
  awayWin: number
  banker: {
    label: string
    shortLabel: string
    probability: number
    side?: PickSide
  }
  plusOne: {
    label: string
    shortLabel: string
    probability: number
    rule: 'btts' | 'fallback'
  }
  predictedHome: number
  predictedAway: number
  totalXg: number
}

export type LedgerRole = 'banker' | 'plus1'

export type LedgerBet = {
  id: string
  fixtureId: string
  role: LedgerRole
  market: string
  selection: string
  selectionShort: string
  probability: number
  fairOdds: number
  settled: boolean
  won: boolean | null
  profit: number | null
  date: string
  dateKey: string
  leagueSlug: string
  leagueShortName: string
  leagueCode: string
  homeName: string
  homeShort: string
  homeLogo: string
  awayName: string
  awayShort: string
  awayLogo: string
  homeScore: number | null
  awayScore: number | null
  status: FixtureStatus
  statusDetail: string
  progress: string
}

export type LedgerSplit = {
  count: number
  won: number
  lost: number
  hitRate: number
  expected: number
  units: number
  roi: number
}

export type LedgerData = {
  generatedAt: string
  todayKey: string
  dataMode: 'live' | 'snapshot'
  historyMode: 'live' | 'unavailable'
  open: LedgerBet[]
  settled: LedgerBet[]
  summary: {
    all: LedgerSplit
    banker: LedgerSplit
    plus1: LedgerSplit
  }
}

export type PlayerWatch = {
  id: string
  name: string
  position: string
  jersey: string
  appearances: number
  goals: number
  assists: number
  impact: number
}

export type TeamNewsItem = InsiderItem

export type LineupPlayer = {
  id: string
  name: string
  shortName: string
  jersey: string
  positionCode: string
  positionName: string
  group: 'GK' | 'DEF' | 'MID' | 'FWD'
  rating: number | null
  appearances: number
  goals: number
  assists: number
  shots: number
  age: number | null
  nationality: string
}

export type LineupSource = 'confirmed' | 'last' | 'projected'

export type TeamLineup = {
  teamId: string
  formation: string
  goalkeeper: LineupPlayer | null
  rows: LineupPlayer[][]
  bench: LineupPlayer[]
  source: LineupSource
  sourceLabel: string
  sourceNote: string
}

export type StandingSplit = {
  played: number
  wins: number
  draws: number
  losses: number
  gf: number
  ga: number
  gd: number
  points: number
  ppg: number
  form: string
}

export type StandingRow = {
  teamId: string
  name: string
  shortName: string
  abbr: string
  logo: string
  rank: number
  avgRating: number
  all: StandingSplit
  home: StandingSplit | null
  away: StandingSplit | null
}

export type StandingZoneTone = 'cl' | 'el' | 'conf' | 'rel' | 'promo' | 'playoff'

export type StandingZone = {
  key: string
  label: string
  tone: StandingZoneTone
  from: number
  to: number
}

export type LeagueStandings = {
  leagueSlug: string
  leagueName: string
  leagueCountry: string
  leagueCode: string
  seasonYear: number
  seasonLabel: string
  updatedAt: string
  rows: StandingRow[]
  zones: StandingZone[]
}
