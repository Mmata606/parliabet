import { eq, inArray, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leagues, matches, teams } from '@/lib/db/schema'
import { fixtureKey } from '@/lib/csv'
import { buildDemoFixtures, DEMO_LEAGUE_NAME } from '@/lib/demo-data'
import { sastDateKey } from '@/lib/engine/time'

export type DemoSeedResult = {
  league: string
  inserted: number
  skipped: number
}

export async function seedDemoData(): Promise<DemoSeedResult> {
  const fixtures = buildDemoFixtures()
  const teamNames = Array.from(new Set(fixtures.flatMap((f) => [f.homeTeam, f.awayTeam])))

  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(551122)`)

    let [league] = await tx
      .select()
      .from(leagues)
      .where(eq(leagues.name, DEMO_LEAGUE_NAME))
      .limit(1)
    if (!league) {
      ;[league] = await tx
        .insert(leagues)
        .values({ name: DEMO_LEAGUE_NAME, isDemo: true })
        .returning()
    }

    await tx
      .insert(teams)
      .values(teamNames.map((name) => ({ name })))
      .onConflictDoNothing()

    const teamRows = await tx.select().from(teams).where(inArray(teams.name, teamNames))
    const idByName = new Map(teamRows.map((team) => [team.name, team.id]))
    const nameById = new Map(teamRows.map((team) => [team.id, team.name]))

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

    const toInsert = fixtures.filter(
      (fixture) => !existingKeys.has(fixtureKey(fixture.date, fixture.homeTeam, fixture.awayTeam)),
    )

    if (toInsert.length > 0) {
      await tx.insert(matches).values(
        toInsert.map((fixture) => ({
          leagueId: league.id,
          homeTeamId: idByName.get(fixture.homeTeam)!,
          awayTeamId: idByName.get(fixture.awayTeam)!,
          kickoff: new Date(fixture.kickoff),
          homeGoals: fixture.homeGoals,
          awayGoals: fixture.awayGoals,
          isDemo: true,
        })),
      )
    }

    return {
      league: DEMO_LEAGUE_NAME,
      inserted: toInsert.length,
      skipped: fixtures.length - toInsert.length,
    }
  })
}
