import type { Metadata } from 'next'
import Link from 'next/link'
import { MatchList } from '@/components/match-list'
import { formatPercent } from '@/lib/format'
import { getBoardData, summariseModel } from '@/lib/queries'

export const metadata: Metadata = {
  title: 'Match board — model probabilities for every fixture',
  description:
    'Every fixture on the board priced by one engine: Elo ratings, attack and defence goal strength, and a Poisson score matrix. Kickoff times shown in SAST.',
}

function StatCell({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="bg-card px-4 py-3">
      <dt className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-1 font-mono text-xl font-medium text-foreground tabular">{value}</dd>
      {hint && <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  )
}

function LegendKey({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
      <span aria-hidden="true" className={`h-2 w-2 rounded-[2px] ${color}`} />
      {label}
    </span>
  )
}

export default async function HomePage() {
  const { analyses } = await getBoardData()
  const summary = summariseModel(analyses)

  const upcoming = analyses
    .filter((analysis) => analysis.outcome === null)
    .sort((a, b) => new Date(a.match.kickoff).getTime() - new Date(b.match.kickoff).getTime())
  const results = analyses
    .filter((analysis) => analysis.outcome !== null)
    .sort((a, b) => new Date(b.match.kickoff).getTime() - new Date(a.match.kickoff).getTime())

  const isEmpty = analyses.length === 0
  const pickRate = summary.picks > 0 && summary.hitRate !== null ? formatPercent(summary.hitRate) : '—'

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16">
      <section className="border-b border-border py-8 sm:py-10">
        <p className="font-mono text-xs tracking-[0.2em] text-home uppercase">Match board</p>
        <h1 className="mt-3 max-w-2xl text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-3xl">
          Model probabilities for every fixture
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground">
          Every fixture is priced by one engine: Elo ratings, attack and defence goal strength,
          then an Elo tilt on expected goals feeding a Poisson score matrix. Tap any match for the
          indicator snapshot behind the call and how the ratings moved.
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
          <StatCell label="Upcoming" value={String(summary.upcoming)} hint="Awaiting kickoff" />
          <StatCell label="Results" value={String(summary.finished)} hint="Replayed in date order" />
          <StatCell label="Leagues" value={String(summary.leagues)} hint="Per-league dedupe" />
          <StatCell
            label="Top-pick hit rate"
            value={pickRate}
            hint={`${summary.hits} of ${summary.picks} finished matches`}
          />
        </dl>

        {summary.hasDemo && (
          <p className="mt-4 rounded-md border border-away/30 bg-away/[0.06] px-3 py-2 text-xs leading-relaxed text-away">
            This board includes <span className="font-mono font-medium">DEMO</span> fixtures:
            synthetic results for fictional clubs, clearly flagged wherever they appear. They are
            not real match results.
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <LegendKey color="bg-home" label="Home win" />
          <LegendKey color="bg-draw" label="Draw" />
          <LegendKey color="bg-away" label="Away win" />
          <Link
            href="/method"
            className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase underline-offset-4 hover:text-foreground hover:underline"
          >
            How the model works
          </Link>
        </div>
      </section>

      {isEmpty && (
        <section className="panel mt-8 flex flex-col items-start gap-3 rounded-lg p-6">
          <h2 className="text-lg font-semibold">No fixtures on the board yet</h2>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            The board fills up as soon as a results CSV is imported by an administrator. Imported
            fixtures are replayed chronologically so every rating shown comes only from earlier
            matches.
          </p>
          <Link
            href="/import"
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 font-mono text-xs font-semibold tracking-widest text-primary-foreground uppercase transition-opacity hover:opacity-90"
          >
            Go to import
          </Link>
        </section>
      )}

      {upcoming.length > 0 && (
        <section aria-labelledby="upcoming-heading" className="mt-10">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 id="upcoming-heading" className="text-lg font-semibold tracking-tight">
              Upcoming fixtures
            </h2>
            <span className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
              Times in SAST
            </span>
          </div>
          <MatchList analyses={upcoming} />
        </section>
      )}

      {results.length > 0 && (
        <section aria-labelledby="results-heading" className="mt-12">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 id="results-heading" className="text-lg font-semibold tracking-tight">
              Latest results
            </h2>
            <span className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
              1 · X · 2 model probabilities
            </span>
          </div>
          <MatchList analyses={results} />
        </section>
      )}

      <footer className="mt-12 border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground">
        Model probabilities are statistical estimates built from imported results, not betting advice
        or guarantees.
      </footer>
    </main>
  )
}
