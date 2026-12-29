import type { MatchOdds } from '@/lib/engine/types'

export type CsvRowError = {
  line: number
  message: string
}

export type ParsedResultRow = {
  line: number
  date: string
  homeTeam: string
  awayTeam: string
  homeGoals: number
  awayGoals: number
  odds: MatchOdds | null
}

export type ParsedResultsCsv = {
  headerErrors: string[]
  rows: ParsedResultRow[]
  errors: CsvRowError[]
}

export const MAX_CSV_ROWS = 2000
const MAX_GOALS = 30
const MAX_TEAM_NAME = 80

const REQUIRED_HEADERS = ['date', 'hometeam', 'awayteam', 'fthg', 'ftag'] as const
const ODDS_ALIASES: Array<[keyof MatchOdds, string[]]> = [
  ['home', ['homeodds', 'b365h', 'hh']],
  ['draw', ['drawodds', 'b365d', 'dd']],
  ['away', ['awayodds', 'b365a', 'aa']],
]

function normaliseHeader(value: string): string {
  return value.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/[\s_-]+/g, '')
}

/** RFC 4180-style CSV parser: handles quoted fields, escaped quotes and CRLF. */
export function parseCsv(input: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += char
      }
      continue
    }

    if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') i++
      row.push(field)
      field = ''
      if (row.some((cell) => cell.trim() !== '')) rows.push(row)
      row = []
    } else {
      field += char
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field)
    if (row.some((cell) => cell.trim() !== '')) rows.push(row)
  }

  return rows
}

/** Parses YYYY-MM-DD, YYYY/MM/DD, DD/MM/YYYY or DD-MM-YYYY into a YYYY-MM-DD key. */
export function parseCsvDate(raw: string): string | null {
  const value = raw.trim()
  let year: number
  let month: number
  let day: number

  let match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(value)
  if (match) {
    year = Number(match[1])
    month = Number(match[2])
    day = Number(match[3])
  } else {
    match = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(value)
    if (!match) return null
    day = Number(match[1])
    month = Number(match[2])
    year = Number(match[3])
  }

  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }

  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function cleanTeam(value: string): string {
  return value.trim().replace(/\s+/g, ' ')
}

function parseGoals(raw: string): number | null {
  const value = raw.trim()
  if (!/^\d{1,2}$/.test(value)) return null
  const goals = Number(value)
  return goals >= 0 && goals <= MAX_GOALS ? goals : null
}

function parseOdds(raw: string): number | null {
  const value = raw.trim()
  if (value === '') return null
  if (!/^\d+(\.\d+)?$/.test(value)) return null
  const odds = Number(value)
  return Number.isFinite(odds) && odds > 1 ? odds : null
}

/**
 * Validates a results CSV with columns Date, HomeTeam, AwayTeam, FTHG, FTAG.
 * Optional HomeOdds, DrawOdds, AwayOdds (or B365H/B365D/B365A) columns are parsed when present.
 */
export function parseResultsCsv(input: string): ParsedResultsCsv {
  const table = parseCsv(input ?? '')
  const headerErrors: string[] = []
  const errors: CsvRowError[] = []
  const rows: ParsedResultRow[] = []

  if (table.length === 0) {
    return { headerErrors: ['The file is empty. Add a header row and at least one result.'], rows, errors }
  }

  const header = table[0].map(normaliseHeader)
  const index = new Map<string, number>()
  header.forEach((name, position) => {
    if (name && !index.has(name)) index.set(name, position)
  })

  const missing = REQUIRED_HEADERS.filter((name) => !index.has(name))
  if (missing.length > 0) {
    return {
      headerErrors: [
        `Missing required column${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}. Required headers are Date, HomeTeam, AwayTeam, FTHG, FTAG.`,
      ],
      rows,
      errors,
    }
  }

  const oddsColumns: Partial<Record<keyof MatchOdds, number>> = {}
  for (const [key, aliases] of ODDS_ALIASES) {
    const alias = aliases.find((name) => index.has(name))
    if (alias) oddsColumns[key] = index.get(alias)
  }
  const oddsPresent = ODDS_ALIASES.some(([key]) => oddsColumns[key] !== undefined)
  const oddsComplete = ODDS_ALIASES.every(([key]) => oddsColumns[key] !== undefined)

  const dataRows = table.slice(1)
  if (dataRows.length === 0) {
    return { headerErrors: ['The file has a header but no result rows.'], rows, errors }
  }
  if (dataRows.length > MAX_CSV_ROWS) {
    return {
      headerErrors: [`Too many rows (${dataRows.length}). Import at most ${MAX_CSV_ROWS} fixtures at a time.`],
      rows,
      errors,
    }
  }

  const seen = new Map<string, number>()

  dataRows.forEach((cells, position) => {
    const line = position + 2
    const cell = (name: string) => {
      const at = index.get(name)
      return at === undefined ? '' : (cells[at] ?? '').trim()
    }

    const date = parseCsvDate(cell('date'))
    const homeTeam = cleanTeam(cell('hometeam'))
    const awayTeam = cleanTeam(cell('awayteam'))
    const homeGoals = parseGoals(cell('fthg'))
    const awayGoals = parseGoals(cell('ftag'))

    const messages: string[] = []
    if (!date) messages.push('Date must be a real date (YYYY-MM-DD or DD/MM/YYYY).')
    if (!homeTeam || homeTeam.length > MAX_TEAM_NAME) messages.push('HomeTeam is missing or too long.')
    if (!awayTeam || awayTeam.length > MAX_TEAM_NAME) messages.push('AwayTeam is missing or too long.')
    if (homeTeam && awayTeam && homeTeam.toLowerCase() === awayTeam.toLowerCase()) {
      messages.push('HomeTeam and AwayTeam must be different teams.')
    }
    if (homeGoals === null) messages.push(`FTHG must be a whole number between 0 and ${MAX_GOALS}.`)
    if (awayGoals === null) messages.push(`FTAG must be a whole number between 0 and ${MAX_GOALS}.`)

    let odds: MatchOdds | null = null
    if (oddsPresent) {
      if (!oddsComplete) {
        messages.push('Provide all three odds columns (HomeOdds, DrawOdds, AwayOdds) or none.')
      } else {
        const home = parseOdds(cells[oddsColumns.home!] ?? '')
        const draw = parseOdds(cells[oddsColumns.draw!] ?? '')
        const away = parseOdds(cells[oddsColumns.away!] ?? '')
        if (home === null || draw === null || away === null) {
          messages.push('Odds must be decimal prices greater than 1.00.')
        } else {
          odds = { home, draw, away }
        }
      }
    }

    if (messages.length === 0 && date && homeTeam && awayTeam) {
      const key = `${date}|${homeTeam.toLowerCase()}|${awayTeam.toLowerCase()}`
      const firstLine = seen.get(key)
      if (firstLine !== undefined) {
        messages.push(`Duplicate fixture in file (same teams and date as row ${firstLine}).`)
      } else {
        seen.set(key, line)
      }
    }

    if (messages.length > 0) {
      errors.push({ line, message: messages.join(' ') })
      return
    }

    rows.push({
      line,
      date: date!,
      homeTeam,
      awayTeam,
      homeGoals: homeGoals!,
      awayGoals: awayGoals!,
      odds,
    })
  })

  return { headerErrors, rows, errors }
}

/** Builds the duplicate key used to reject fixtures that are already stored. */
export function fixtureKey(date: string, homeTeam: string, awayTeam: string): string {
  return `${date}|${homeTeam.trim().toLowerCase()}|${awayTeam.trim().toLowerCase()}`
}
