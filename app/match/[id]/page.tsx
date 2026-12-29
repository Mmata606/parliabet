import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { DemoBadge } from '@/components/demo-badge'
import { IndicatorCharts } from '@/components/match/indicator-charts'
import { IndicatorSnapshot } from '@/components/match/indicator-snapshot'
import { ProbabilityVerdict } from '@/components/match/probability-verdict'
import { sastLongDate, sastTime } from '@/lib/engine'
import { formatPercent } from '@/lib/format'
import { getMatchPageData } from '@/lib/queries'

type PageProps = {
  params: Promise<{ id: string }>
}

function parseId(raw: string): number | null {
  if (!/^\d{1,9}$/.test(raw)) return null
  const id = Number(raw)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const numericId = parseId(id)
  const data = numericId ? await getMatchPageData(numericId) : null
  if (!data) return { title: 'Fixture not found' }

  const { match, analysis } = data
  const { home, draw, away } = analysis.prediction
  return {
    title: `${match.homeTeam} v ${match.awayTeam} — model call`,
    description: `${sastLongDate(match.kickoff)} at ${sastTime(match.kickoff)} SAST. Model probabilities: home ${formatPercent(home)}, draw ${formatPercent(draw)}, away ${formatPercent(away)}.${match.isDemo ? ' DEMO fixture with synthetic data.' : ''}`,
  }
}

export default async function MatchPage({ params }: PageProps) {
  const { id } = await params
  const numericId = parseId(id)
  if (!numericId) notFound()

  const data = await getMatchPageData(numericId)
  if (!data) notFound()

  const { match, analysis, homeHistory, awayHistory } = data
  const played = analysis.outcome !== null

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16">
      <div className="pt-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-mono text-xs tracking-wider text-muted-foreground uppercase transition-colors hover:text-foreground"
        >
          <span aria-hidden="true">←</span> Board
        </Link>
      </div>

      <header className="mt-4 flex flex-col gap-4 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
          <span>{match.leagueName}</span>
          {match.isDemo && <DemoBadge />}
          <span aria-hidden="true">·</span>
          <time dateTime={match.kickoff}>
            {sastLongDate(match.kickoff)} · {sastTime(match.kickoff)} SAST
          </time>
        </div>

        <h1 className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
          <span className="truncate text-right text-lg font-semibold tracking-tight sm:text-2xl">
            {match.homeTeam}
          </span>
          <span className="flex flex-col items-center gap-1">
            {played ? (
              <span className="font-mono text-2xl font-semibold text-foreground tabular sm:text-3xl">
                {match.homeGoals}
                <span className="px-1 text-muted-foreground">–</span>
                {match.awayGoals}
              </span>
            ) : (
              <span className="font-mono text-sm text-muted-foreground">
                {sastTime(match.kickoff)}
              </span>
            )}
            <span className="rounded-sm border border-border px-1.5 py-px font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
              {played ? 'Full time' : 'Upcoming'}
            </span>
          </span>
          <span className="truncate text-left text-lg font-semibold tracking-tight sm:text-2xl">
            {match.awayTeam}
          </span>
        </h1>
      </header>

      <div className="mt-6 flex flex-col gap-5">
        <ProbabilityVerdict analysis={analysis} />

        <IndicatorSnapshot
          analysis={analysis}
          homeHistory={homeHistory}
          awayHistory={awayHistory}
        />

        <section aria-labelledby="trends-heading" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="trends-heading" className="text-lg font-semibold tracking-tight">
              Indicator trends
            </h2>
            <span className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
              Last 24 matches
            </span>
          </div>
          <IndicatorCharts
            homeTeam={match.homeTeam}
            awayTeam={match.awayTeam}
            homeHistory={homeHistory}
            awayHistory={awayHistory}
          />
        </section>

        <p className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
          Probabilities come from a Poisson score matrix over 0–10 goals, using indicator values
          taken at kickoff. Results are replayed in chronological order by Africa/Johannesburg
          calendar day, so every match is predicted before any of that day&apos;s scores are applied.
          {match.isDemo && ' This fixture is DEMO data: synthetic teams and scorelines, not real results.'}
        </p>
      </div>
    </main>
  )
}
