import type { Metadata } from 'next'
import Link from 'next/link'
import { StandingsPanel } from '@/components/match/standings-panel'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { LEAGUES, LEAGUE_BY_SLUG } from '@/lib/leagues'
import { getLeagueStandings } from '@/lib/standings'
import { cn } from '@/lib/utils'

export const revalidate = 120

export const metadata: Metadata = {
  title: 'Standings — league tables with average player ratings',
  description:
    'Live league tables with points, goal difference, Parliabet average squad ratings, competition zones and home or away splits across Europe.',
}

type StandingsPageProps = {
  searchParams: Promise<{ league?: string; team?: string }>
}

export default async function StandingsPage({ searchParams }: StandingsPageProps) {
  const params = await searchParams
  const leagueSlug =
    typeof params.league === 'string' && LEAGUE_BY_SLUG[params.league]
      ? params.league
      : 'eng.1'
  const league = LEAGUE_BY_SLUG[leagueSlug]
  const teamId =
    typeof params.team === 'string' && /^\d+$/.test(params.team)
      ? params.team
      : undefined
  const standings = await getLeagueStandings(leagueSlug)

  return (
    <>
      <SiteHeader />
      <main>
        <div className="mx-auto max-w-[1180px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7">
          <div className="turf-stripes overflow-hidden rounded-[28px] bg-ink p-6 text-paper paper-shadow sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
                Standings
              </p>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/55">
                Seven divisions · ESPN tables · PBL ratings
              </span>
            </div>
            <h1 className="mt-5 max-w-3xl text-balance font-display text-[clamp(2.3rem,5vw,4.2rem)] font-extrabold leading-[0.92] tracking-[-0.06em]">
              The table, with a rating attached.
            </h1>
            <p className="mt-4 max-w-2xl text-pretty text-sm leading-relaxed text-paper/70 sm:text-base">
              Points and goal difference as they stand, next to the Parliabet
              average squad rating and the competition places. Flip between the
              full table and home or away splits built from every completed
              league fixture this season.
            </p>
            <Link
              href="/#fixtures"
              prefetch={false}
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-paper/20 px-4 py-2 text-xs font-bold text-paper transition-colors hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
            >
              Back to the matchday card
            </Link>
          </div>

          <nav
            aria-label="Choose a league"
            className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1"
          >
            {LEAGUES.map((item) => {
              const active = item.slug === leagueSlug
              return (
                <Link
                  key={item.slug}
                  href={`/standings?league=${item.slug}`}
                  prefetch={false}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'whitespace-nowrap rounded-full border px-4 py-2 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'border-ink bg-ink text-lime'
                      : 'border-ink/15 bg-card text-ink hover:bg-secondary',
                  )}
                >
                  {item.shortName}
                </Link>
              )
            })}
          </nav>

          <div className="mt-5 pb-12">
            {standings ? (
              <StandingsPanel
                id="league-table"
                eyebrow="League table"
                standings={standings}
                highlightTeamIds={teamId ? [teamId] : []}
                highlightLabel="Selected team"
                description={`Every ${league.shortName} club with points, goal difference and the Parliabet average squad rating. Home and away splits come from each club's completed league fixtures.`}
              />
            ) : (
              <p className="rounded-3xl border border-ink/10 bg-card p-6 text-sm leading-relaxed text-muted-foreground paper-shadow">
                The table feed did not come back for this league right now. Pick
                another competition above or refresh in a moment.
              </p>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
