import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { InsiderWire } from '@/components/insider-wire'
import { GoalForecast } from '@/components/match/goal-forecast'
import { MarketBoard } from '@/components/match/market-board'
import { MatchFacts, RelatedReads } from '@/components/match/match-sidebar'
import { MatchHero } from '@/components/match/match-hero'
import { PlayerWatch } from '@/components/match/player-watch'
import { TeamCompare } from '@/components/match/team-compare'
import { Verdict } from '@/components/match/verdict'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { SponsorSlot } from '@/components/sponsor-slot'
import { getFixtureById, getMatchweek, getMatchExtras } from '@/lib/feed'
import { pct } from '@/lib/format'

export const revalidate = 120

type MatchPageProps = {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: MatchPageProps): Promise<Metadata> {
  const { id } = await params
  const fixture = await getFixtureById(decodeURIComponent(id))

  if (!fixture) {
    return {
      title: 'Match read not found',
      description: 'This fixture is not on the current Parliabet card.',
    }
  }

  const { home, away, prediction } = fixture
  const title = `${home.shortName} vs ${away.shortName} prediction — goals, BTTS & Plus 1`
  const description = `${fixture.leagueShortName} read: ${prediction.banker.label} at ${pct(
    prediction.banker.probability,
  )}, Plus 1 ${prediction.plusOne.label} at ${pct(
    prediction.plusOne.probability,
  )}. Expected goals ${prediction.goals.homeXg.toFixed(2)}–${prediction.goals.awayXg.toFixed(
    2,
  )} and 25 modelled markets.`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      siteName: 'PARLIABET',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

export default async function MatchPage({ params }: MatchPageProps) {
  const { id } = await params
  const fixtureId = decodeURIComponent(id)
  const fixture = await getFixtureById(fixtureId)

  if (!fixture) notFound()

  const [extras, matchweek] = await Promise.all([
    getMatchExtras(fixtureId),
    getMatchweek(),
  ])

  const homePlayers = extras?.homePlayers ?? []
  const awayPlayers = extras?.awayPlayers ?? []
  const teamNews = extras?.teamNews ?? []
  const related = extras?.related ?? []

  return (
    <>
      <SiteHeader />
      <main>
        <div className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Link
              href="/#fixtures"
              className="inline-flex items-center gap-1 rounded-full font-semibold text-ink transition-colors hover:text-moss focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft aria-hidden="true" className="size-3.5" />
              All fixtures
            </Link>
            <span aria-hidden="true">/</span>
            <span>{fixture.leagueShortName}</span>
            <span aria-hidden="true">/</span>
            <span className="text-ink">{fixture.home.shortName} v {fixture.away.shortName}</span>
          </nav>

          <MatchHero fixture={fixture} />

          {matchweek.dataMode === 'snapshot' ? (
            <div
              role="status"
              className="mt-4 rounded-2xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-xs leading-relaxed text-ink"
            >
              {matchweek.dataNote}
            </div>
          ) : null}

          <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-6">
            <div className="flex min-w-0 flex-col gap-5 lg:col-span-8">
              <Verdict fixture={fixture} />
              <InsiderWire items={teamNews} title="Inside the noise" compact />
              <MarketBoard fixture={fixture} />
              <GoalForecast fixture={fixture} />
              <TeamCompare fixture={fixture} />
              <PlayerWatch
                fixture={fixture}
                homePlayers={homePlayers}
                awayPlayers={awayPlayers}
              />
              <SponsorSlot variant="inline" />
            </div>

            <aside
              aria-label="Match facts and more reads"
              className="flex min-w-0 flex-col gap-5 lg:col-span-4"
            >
              <MatchFacts fixture={fixture} generatedAt={matchweek.generatedAt} />
              <RelatedReads related={related} />
              <SponsorSlot variant="panel" />
            </aside>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
