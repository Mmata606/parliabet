import { ProbabilityStrip } from '@/components/probability-strip'
import { topPick } from '@/lib/engine'
import { formatDecimal, formatPercent } from '@/lib/format'
import type { BoardAnalysis } from '@/lib/queries'
import { cn } from '@/lib/utils'

const OUTCOME_LABEL = { home: 'Home win', draw: 'Draw', away: 'Away win' } as const

export function ProbabilityVerdict({ analysis }: { analysis: BoardAnalysis }) {
  const { match, prediction, outcome, snapshot } = analysis
  const pick = topPick(prediction)
  const played = outcome !== null
  const hit = played && pick === outcome

  const tiles = [
    {
      key: 'home' as const,
      label: '1 · Home win',
      detail: match.homeTeam,
      value: prediction.home,
      accent: 'text-home',
    },
    {
      key: 'draw' as const,
      label: 'X · Draw',
      detail: 'Level after 90 minutes',
      value: prediction.draw,
      accent: 'text-draw',
    },
    {
      key: 'away' as const,
      label: '2 · Away win',
      detail: match.awayTeam,
      value: prediction.away,
      accent: 'text-away',
    },
  ]

  return (
    <section aria-labelledby="verdict-heading" className="panel overflow-hidden rounded-lg">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
        <h2
          id="verdict-heading"
          className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase"
        >
          Model call
        </h2>
        <span className="font-mono text-[11px] text-muted-foreground">
          Poisson 0–10 goals · Elo tilt ×{formatDecimal(prediction.tilt)}
        </span>
      </header>

      <div className="grid grid-cols-3 gap-px bg-border">
        {tiles.map((tile) => (
          <div
            key={tile.key}
            className={cn('bg-card px-3 py-4 sm:px-5', pick === tile.key && 'bg-secondary/50')}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
                {tile.label}
              </span>
              {pick === tile.key && (
                <span className="hidden font-mono text-[10px] tracking-widest text-foreground uppercase sm:inline">
                  Pick
                </span>
              )}
            </div>
            <p
              className={cn(
                'mt-2 font-mono text-2xl font-semibold tabular sm:text-3xl',
                tile.accent,
              )}
            >
              {formatPercent(tile.value)}
            </p>
            <p className="mt-1 truncate text-xs text-muted-foreground">{tile.detail}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-4 px-5 py-4">
        <ProbabilityStrip
          home={prediction.home}
          draw={prediction.draw}
          away={prediction.away}
          className="h-2"
        />

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          <div>
            <dt className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              Expected goals
            </dt>
            <dd className="mt-0.5 font-mono text-sm text-foreground tabular">
              {formatDecimal(prediction.expectedHomeGoals)} – {formatDecimal(prediction.expectedAwayGoals)}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              Likeliest score
            </dt>
            <dd className="mt-0.5 font-mono text-sm text-foreground tabular">
              {prediction.mostLikelyScore.home}–{prediction.mostLikelyScore.away}{' '}
              <span className="text-muted-foreground">
                {formatPercent(prediction.mostLikelyScore.probability, 1)}
              </span>
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              Elo edge
            </dt>
            <dd className="mt-0.5 font-mono text-sm text-foreground tabular">
              {Math.round(snapshot.elo.home - snapshot.elo.away) >= 0 ? '+' : ''}
              {Math.round(snapshot.elo.home - snapshot.elo.away)}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              Actual result
            </dt>
            <dd className="mt-0.5 font-mono text-sm text-foreground tabular">
              {played ? `${match.homeGoals}–${match.awayGoals}` : 'Not played'}
            </dd>
          </div>
        </dl>

        {played && (
          <p
            className={cn(
              'rounded-md border px-3 py-2 text-xs leading-relaxed',
              hit
                ? 'border-home/30 bg-home/[0.06] text-foreground'
                : 'border-warn/30 bg-warn/[0.06] text-foreground',
            )}
          >
            Model top pick: <span className="font-medium">{OUTCOME_LABEL[pick]}</span>{' '}
            <span
              className={cn(
                'font-mono tracking-wider uppercase',
                hit ? 'text-home' : 'text-warn',
              )}
            >
              {hit ? 'landed' : 'missed'}
            </span>{' '}
            — the match finished as a {OUTCOME_LABEL[outcome].toLowerCase()}.
          </p>
        )}
      </div>
    </section>
  )
}
