import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { InsiderWire } from '@/components/insider-wire'
import { GoalForecast } from '@/components/match/goal-forecast'
import { IndicatorCharts } from '@/components/match/indicator-charts'
import { IndicatorSnapshot, IndicatorsUnavailable } from '@/components/match/indicator-snapshot'
import { LineupsPitch } from '@/components/match/lineups-pitch'
import { MarketBoard } from '@/components/match/market-board'
import { MatchFacts, RelatedReads } from '@/components/match/match-sidebar'
import { MatchHero } from '@/components/match/match-hero'
import { MatchTabs } from '@/components/match/match-tabs'
import { PlayerWatch } from '@/components/match/player-watch'
import { StandingsPanel } from '@/components/match/standings-panel'
import { TeamCompare } from '@/components/match/team-compare'
import { Verdict } from '@/components/match/verdict'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { SponsorSlot } from '@/components/sponsor-slot'
import { getFixtureById, getMatchweek, getMatchExtras } from '@/lib/feed'
import { pct } from '@/lib/format'
import { getFixtureIndicators } from '@/lib/indicators'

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

  const [extras, matchweek, indicators] = await Promise.all([
    getMatchExtras(fixtureId),
    getMatchweek(),
    getFixtureIndicators(fixture).catch((error) => {
      console.log('[v0] Indicators unavailable for fixture:', fixtureId, error)
      return null
    }),
  ])

  const homePlayers = extras?.homePlayers ?? []
  const awayPlayers = extras?.awayPlayers ?? []
  const teamNews = extras?.teamNews ?? []
  const related = extras?.related ?? []
  const lineups = extras?.lineups ?? { home: null, away: null }
  const standings = extras?.standings ?? null
  const hasLineups = Boolean(lineups.home || lineups.away)
  const sectionTabs = [
    { href: '#verdict', label: 'Read' },
    { href: '#indicators', label: 'Indicators' },
    ...(hasLineups ? [{ href: '#lineups', label: 'Lineups' }] : []),
    ...(standings ? [{ href: '#standings', label: 'Standings' }] : []),
    { href: '#markets', label: 'Markets' },
    { href: '#forecast', label: 'Goals' },
    { href: '#squad', label: 'Players' },
  ]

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

          <MatchTabs tabs={sectionTabs} />

          <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-6">
            <div className="flex min-w-0 flex-col gap-5 lg:col-span-8">
              <div id="verdict" className="scroll-mt-32">
                <Verdict fixture={fixture} />
              </div>
              {indicators ? (
                <>
                  <IndicatorSnapshot
                    homeName={fixture.home.shortName}
                    awayName={fixture.away.shortName}
                    leagueName={fixture.leagueShortName}
                    snapshot={indicators.snapshot}
                    homeHistory={indicators.homeHistory}
                    awayHistory={indicators.awayHistory}
                  />
                  <IndicatorCharts
                    homeTeam={fixture.home.shortName}
                    awayTeam={fixture.away.shortName}
                    homeHistory={indicators.homeHistory}
                    awayHistory={indicators.awayHistory}
                  />
                </>
              ) : (
                <IndicatorsUnavailable />
              )}
              {hasLineups ? (
                <LineupsPitch
                  home={{
                    name: fixture.home.name,
                    shortName: fixture.home.shortName,
                    logo: fixture.home.logo,
                    lineup: lineups.home,
                  }}
                  away={{
                    name: fixture.away.name,
                    shortName: fixture.away.shortName,
                    logo: fixture.away.logo,
                    lineup: lineups.away,
                  }}
                />
              ) : null}
              {standings ? (
                <StandingsPanel
                  standings={standings}
                  compact
                  highlightTeamIds={[fixture.home.id, fixture.away.id]}
                  highlightLabel="In this match"
                  fullTableHref={`/standings?league=${standings.leagueSlug}&team=${fixture.home.id}`}
                  description={`Where ${fixture.home.shortName} and ${fixture.away.shortName} sit in the ${standings.leagueName} ${standings.seasonLabel} table, with the Parliabet average squad rating and the competition places marked.`}
                />
              ) : null}
              <InsiderWire items={teamNews} title="Inside the noise" compact />
              <div id="markets" className="scroll-mt-32">
                <MarketBoard fixture={fixture} />
              </div>
              <div id="forecast" className="scroll-mt-32">
                <GoalForecast fixture={fixture} />
              </div>
              <TeamCompare fixture={fixture} />
              <div id="squad" className="scroll-mt-32">
                <PlayerWatch
                  fixture={fixture}
                  homePlayers={homePlayers}
                  awayPlayers={awayPlayers}
                />
              </div>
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
