import { describe, expect, it } from 'vitest'
import { fixtureKey, parseCsv, parseCsvDate, parseResultsCsv } from './csv'

const HEADER = 'Date,HomeTeam,AwayTeam,FTHG,FTAG'

describe('parseCsv', () => {
  it('handles quoted fields, escaped quotes and CRLF line endings', () => {
    const rows = parseCsv('a,b\r\n"hello, world","say ""hi"""\r\n\r\n1,2\r\n')
    expect(rows).toEqual([
      ['a', 'b'],
      ['hello, world', 'say "hi"'],
      ['1', '2'],
    ])
  })
})

describe('parseCsvDate', () => {
  it('accepts ISO and day-first dates', () => {
    expect(parseCsvDate('2025-08-16')).toBe('2025-08-16')
    expect(parseCsvDate('16/08/2025')).toBe('2025-08-16')
    expect(parseCsvDate('16-08-2025')).toBe('2025-08-16')
    expect(parseCsvDate(' 2025/8/6 ')).toBe('2025-08-06')
  })

  it('rejects impossible or unrecognised dates', () => {
    expect(parseCsvDate('31/02/2025')).toBeNull()
    expect(parseCsvDate('16 Aug 2025')).toBeNull()
    expect(parseCsvDate('')).toBeNull()
  })
})

describe('parseResultsCsv', () => {
  it('parses valid rows and ignores header casing, spaces and BOM', () => {
    const csv = `\uFEFFdate, Home Team ,away_team,FTHG,FTAG\n16/08/2025, Northgate  FC ,Harbour Rovers,2,1\n2025-08-23,Harbour Rovers,Northgate FC,0,3`
    const parsed = parseResultsCsv(csv)
    expect(parsed.headerErrors).toEqual([])
    expect(parsed.errors).toEqual([])
    expect(parsed.rows).toEqual([
      {
        line: 2,
        date: '2025-08-16',
        homeTeam: 'Northgate FC',
        awayTeam: 'Harbour Rovers',
        homeGoals: 2,
        awayGoals: 1,
        odds: null,
      },
      {
        line: 3,
        date: '2025-08-23',
        homeTeam: 'Harbour Rovers',
        awayTeam: 'Northgate FC',
        homeGoals: 0,
        awayGoals: 3,
        odds: null,
      },
    ])
  })

  it('parses optional odds columns and their B365 aliases', () => {
    const csv = `Date,HomeTeam,AwayTeam,FTHG,FTAG,B365H,B365D,B365A\n2025-08-16,A,B,1,0,2.1,3.4,3.6`
    const parsed = parseResultsCsv(csv)
    expect(parsed.errors).toEqual([])
    expect(parsed.rows[0].odds).toEqual({ home: 2.1, draw: 3.4, away: 3.6 })
  })

  it('reports missing required headers', () => {
    const parsed = parseResultsCsv('Date,HomeTeam,AwayTeam,FTHG\n2025-08-16,A,B,1')
    expect(parsed.headerErrors.join(' ')).toContain('ftag')
    expect(parsed.rows).toEqual([])
  })

  it('rejects an empty file, header-only file and over-long files', () => {
    expect(parseResultsCsv('').headerErrors).toHaveLength(1)
    expect(parseResultsCsv(HEADER).headerErrors.join(' ')).toContain('no result rows')
    const rows = Array.from({ length: 2001 }, (_, i) => `2025-08-16,A${i},B${i},1,0`)
    const parsed = parseResultsCsv([HEADER, ...rows].join('\n'))
    expect(parsed.headerErrors.join(' ')).toContain('Too many rows')
  })

  it('reports every invalid row with its line number', () => {
    const csv = [
      HEADER,
      'not-a-date,A,B,1,0',
      '2025-08-16,A,A,1,0',
      '2025-08-16,A,B,1,-2',
      '2025-08-16,A,B,x,0',
      '2025-08-16,,B,1,0',
      '2025-08-16,A,B,1,0',
    ].join('\n')
    const parsed = parseResultsCsv(csv)
    expect(parsed.errors.map((e) => e.line)).toEqual([2, 3, 4, 5, 6])
    expect(parsed.errors[1].message).toContain('different teams')
    expect(parsed.errors[2].message).toContain('FTAG')
    expect(parsed.errors[3].message).toContain('FTHG')
    expect(parsed.errors[4].message).toContain('HomeTeam')
    expect(parsed.rows).toHaveLength(1)
  })

  it('flags duplicate fixtures inside the file by date, home team and away team', () => {
    const csv = [
      HEADER,
      '2025-08-16,A,B,1,0',
      '16/08/2025,a,b,2,0',
      '2025-08-16,B,A,1,0',
    ].join('\n')
    const parsed = parseResultsCsv(csv)
    expect(parsed.errors).toHaveLength(1)
    expect(parsed.errors[0].line).toBe(3)
    expect(parsed.errors[0].message).toContain('Duplicate fixture')
    expect(parsed.rows).toHaveLength(2)
  })

  it('rejects a partial or non-positive odds set', () => {
    const partial = parseResultsCsv(
      'Date,HomeTeam,AwayTeam,FTHG,FTAG,HomeOdds,DrawOdds\n2025-08-16,A,B,1,0,2.1,3.2',
    )
    expect(partial.errors[0].message).toContain('all three odds columns')
    const bad = parseResultsCsv(
      'Date,HomeTeam,AwayTeam,FTHG,FTAG,HomeOdds,DrawOdds,AwayOdds\n2025-08-16,A,B,1,0,2.1,0.5,3.2',
    )
    expect(bad.errors[0].message).toContain('greater than 1.00')
  })

  it('builds a case-insensitive fixture key', () => {
    expect(fixtureKey('2025-08-16', ' Northgate FC ', 'harbour rovers')).toBe(
      '2025-08-16|northgate fc|harbour rovers',
    )
  })
})
