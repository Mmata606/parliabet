import Link from 'next/link'
import { DemoBadge } from '@/components/demo-badge'
import { ProbabilityStrip } from '@/components/probability-strip'
import type { BoardAnalysis } from '@/lib/queries'
import { formatPercent } from '@/lib/format'
import { sastTime, topPick } from '@/lib/engine'

const OUTCOME_LABEL = { home: 'Home win', draw: 'Draw', away: 'Away win' } as const

export function MatchRow({ analysis }: { analysis: BoardAnalysis }) {
  const { match, prediction, outcome, snapshot } = analysis
  const played = outcome !== null
  const pick = topPick(prediction)
  const hit = played && pick === outcome
  const eloDiff = Math.round(snapshot.elo.home - snapshot.elo.away)
  const edgeTeam = eloDiff >= 0 ? match.homeTeam : match.awayTeam

  return (
    <Link
      href={`/match/${match.id}`}
      className="group block border-b border-border/70 px-4 py-3 transition-colors last:border-b-0 hover:bg-secondary/50 focus-visible:bg-secondary/60 focus-visible:outline-none"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-5">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <time
            dateTime={match.kickoff}
            className="w-11 shrink-0 pt-0.5 font-mono text-xs text-muted-foreground tabular"
          >
            {sastTime(match.kickoff)}
          </time>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-medium">
              <span className="truncate">{match.homeTeam}</span>
              {played ? (
                <span className="shrink-0 rounded-sm bg-secondary px-1.5 py-px font-mono text-xs text-foreground tabular">
                  {match.homeGoals}–{match.awayGoals}
                </span>
              ) : (
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground">v</span>
              )}
              <span className="truncate">{match.awayTeam}</span>
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
              <span className="truncate">{match.leagueName}</span>
              {match.isDemo && <DemoBadge />}
              {played ? (
                <span
                  className={
                    hit
                      ? 'font-mono tracking-wide text-home uppercase'
                      : 'font-mono tracking-wide text-warn uppercase'
                  }
                >
                  {OUTCOME_LABEL[pick]} {hit ? 'landed' : 'missed'}
                </span>
              ) : (
                <span className="font-mono tracking-wide">
                  Elo {eloDiff >= 0 ? '+' : ''}
                  {eloDiff} {Math.abs(eloDiff) >= 25 ? edgeTeam : 'even'}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="w-full shrink-0 pl-14 sm:w-44 sm:pl-0 lg:w-52">
          <ProbabilityStrip home={prediction.home} draw={prediction.draw} away={prediction.away} />
          <div className="mt-1.5 flex items-baseline justify-between font-mono text-xs tabular">
            <span className="text-home">{formatPercent(prediction.home)}</span>
            <span className="text-draw">{formatPercent(prediction.draw)}</span>
            <span className="text-away">{formatPercent(prediction.away)}</span>
          </div>
        </div>
      </div>
    </Link>
  )
}
