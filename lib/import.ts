import 'server-only'

import { eq, inArray, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth'
import { fixtureKey, parseResultsCsv, type CsvRowError } from '@/lib/csv'
import { db } from '@/lib/db'
import { leagues, matches, teams } from '@/lib/db/schema'
import { defaultKickoffForDate, sastDateKey } from '@/lib/engine/time'

export type ImportState =
  | { status: 'idle' }
  | { status: 'error'; message: string; headerErrors?: string[]; rowErrors?: CsvRowError[] }
  | {
      status: 'success'
      league: string
      imported: number
      teamsCreated: number
      newLeague: boolean
    }

const MAX_CSV_BYTES = 512 * 1024
const INSERT_CHUNK = 250

export async function importResultsCsv(
  _prev: ImportState,
  formData: FormData,
): Promise<ImportState> {
  const admin = await requireAdmin()
  if (!admin) {
    return {
      status: 'error',
      message: 'Administrator access is required to import results. Sign in with an admin account.',
    }
  }

  const leagueName = String(formData.get('league') ?? '')
    .trim()
    .replace(/\s+/g, ' ')
  if (leagueName.length < 2 || leagueName.length > 60) {
    return { status: 'error', message: 'Enter a league name (2–60 characters).' }
  }

  let csvText = String(formData.get('csv') ?? '')
  const file = formData.get('file')
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_CSV_BYTES) {
      return { status: 'error', message: 'CSV file is larger than 512 KB. Split it into smaller files.' }
    }
    csvText = await file.text()
  }
  csvText = csvText.trim()
  if (!csvText) {
    return { status: 'error', message: 'Paste CSV rows or choose a CSV file to import.' }
  }
  if (csvText.length > MAX_CSV_BYTES) {
    return { status: 'error', message: 'CSV input is larger than 512 KB. Split it into smaller files.' }
  }

  const parsed = parseResultsCsv(csvText)
  if (parsed.headerErrors.length > 0) {
    return {
      status: 'error',
      message: 'The CSV header could not be used.',
      headerErrors: parsed.headerErrors,
    }
  }
  if (parsed.errors.length > 0) {
    return {
      status: 'error',
      message: `Nothing was imported. ${parsed.errors.length} row${parsed.errors.length === 1 ? '' : 's'} failed validation.`,
      rowErrors: parsed.errors,
    }
  }

  const teamNames = Array.from(
    new Set(parsed.rows.flatMap((row) => [row.homeTeam, row.awayTeam])),
  )

  try {
    const outcome = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(884201)`)

      let [league] = await tx
        .select()
        .from(leagues)
        .where(sql`lower(${leagues.name}) = ${leagueName.toLowerCase()}`)
        .limit(1)
      let newLeague = false
      if (!league) {
        ;[league] = await tx
          .insert(leagues)
          .values({ name: leagueName, isDemo: false })
          .returning()
        newLeague = true
      }

      const allTeams = await tx.select({ id: teams.id, name: teams.name }).from(teams)
      const nameById = new Map(allTeams.map((team) => [team.id, team.name]))

      const existing = await tx
        .select({
          kickoff: matches.kickoff,
          homeTeamId: matches.homeTeamId,
          awayTeamId: matches.awayTeamId,
        })
        .from(matches)
        .where(eq(matches.leagueId, league.id))

      const existingKeys = new Set(
        existing.map((row) =>
          fixtureKey(
            sastDateKey(row.kickoff),
            nameById.get(row.homeTeamId) ?? '',
            nameById.get(row.awayTeamId) ?? '',
          ),
        ),
      )

      const duplicates = parsed.rows.filter((row) =>
        existingKeys.has(fixtureKey(row.date, row.homeTeam, row.awayTeam)),
      )
      if (duplicates.length > 0) {
        return {
          ok: false as const,
          rowErrors: duplicates.map<CsvRowError>((row) => ({
            line: row.line,
            message: `Fixture already exists in ${league.name}: ${row.homeTeam} vs ${row.awayTeam} on ${row.date}.`,
          })),
        }
      }

      const createdTeams = await tx
        .insert(teams)
        .values(teamNames.map((name) => ({ name })))
        .onConflictDoNothing()
        .returning({ id: teams.id })

      const teamRows = await tx
        .select({ id: teams.id, name: teams.name })
        .from(teams)
        .where(inArray(teams.name, teamNames))
      const idByName = new Map(teamRows.map((team) => [team.name, team.id]))

      const values = parsed.rows.map((row) => ({
        leagueId: league.id,
        homeTeamId: idByName.get(row.homeTeam)!,
        awayTeamId: idByName.get(row.awayTeam)!,
        kickoff: defaultKickoffForDate(row.date),
        homeGoals: row.homeGoals,
        awayGoals: row.awayGoals,
        homeOdds: row.odds ? row.odds.home.toFixed(3) : null,
        drawOdds: row.odds ? row.odds.draw.toFixed(3) : null,
        awayOdds: row.odds ? row.odds.away.toFixed(3) : null,
        isDemo: false,
      }))

      for (let i = 0; i < values.length; i += INSERT_CHUNK) {
        await tx.insert(matches).values(values.slice(i, i + INSERT_CHUNK))
      }

      return {
        ok: true as const,
        league: league.name,
        newLeague,
        imported: values.length,
        teamsCreated: createdTeams.length,
      }
    })

    if (!outcome.ok) {
      return {
        status: 'error',
        message: `Nothing was imported. ${outcome.rowErrors.length} fixture${outcome.rowErrors.length === 1 ? '' : 's'} already exist.`,
        rowErrors: outcome.rowErrors,
      }
    }

    revalidatePath('/', 'layout')
    return {
      status: 'success',
      league: outcome.league,
      imported: outcome.imported,
      teamsCreated: outcome.teamsCreated,
      newLeague: outcome.newLeague,
    }
  } catch (error) {
    const code = (error as { code?: string; cause?: { code?: string } }).code ??
      (error as { cause?: { code?: string } }).cause?.code
    console.log('[v0] CSV import failed:', error)
    if (code === '23505') {
      return {
        status: 'error',
        message: 'Nothing was imported: a fixture in this file already exists in the league.',
      }
    }
    return { status: 'error', message: 'The import could not be saved. Try again.' }
  }
}
