import { pct } from '@/lib/format'
import type { EnrichedFixture } from '@/lib/types'
import { cn } from '@/lib/utils'
import { TeamLogo } from '../team-logo'

export function GoalForecast({ fixture }: { fixture: EnrichedFixture }) {
  const prediction = fixture.prediction
  const goals = prediction.goals
  const maxBucket = Math.max(...goals.totalGoalsDist.map((bucket) => bucket.probability))
  const bestScoreProb = goals.topScorelines[0]?.probability || 1

  const goalLines = [
    { label: 'Over 1.5 goals', value: prediction.over15, tone: 'normal' },
    { label: 'Over 2.5 goals', value: prediction.over25, tone: 'normal' },
    { label: 'Over 3.5 goals', value: prediction.over35, tone: 'normal' },
    {
      label: 'BTTS — Yes',
      value: prediction.btts,
      tone: prediction.plusOneRule === 'btts' ? 'plus1' : 'normal',
    },
    { label: 'BTTS — No', value: prediction.bttsNo, tone: 'normal' },
  ] as const

  return (
    <section
      aria-labelledby="goals-title"
      className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 lg:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Goal forecast
          </p>
          <h2
            id="goals-title"
            className="mt-2 text-balance font-display text-3xl font-extrabold leading-[0.96] tracking-[-0.05em] sm:text-[38px]"
          >
            Where the goals are.
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-ink/15 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          Poisson matrix
        </span>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-secondary/70 p-4">
          <div className="flex items-center gap-2.5">
            <TeamLogo src={fixture.home.logo} name={fixture.home.name} size="md" />
            <p className="min-w-0 truncate text-xs font-semibold text-muted-foreground">
              {fixture.home.shortName}
            </p>
          </div>
          <p className="mt-4 font-display text-[38px] font-extrabold leading-none tracking-[-0.06em] sm:text-5xl">
            {goals.homeXg.toFixed(2)}
          </p>
          <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
            Expected goals
          </p>
        </div>

        <div className="rounded-2xl bg-secondary/70 p-4 text-right">
          <div className="flex flex-row-reverse items-center gap-2.5">
            <TeamLogo src={fixture.away.logo} name={fixture.away.name} size="md" />
            <p className="min-w-0 truncate text-xs font-semibold text-muted-foreground">
              {fixture.away.shortName}
            </p>
          </div>
          <p className="mt-4 font-display text-[38px] font-extrabold leading-none tracking-[-0.06em] sm:text-5xl">
            {goals.awayXg.toFixed(2)}
          </p>
          <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
            Expected goals
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl bg-ink px-4 py-3.5 text-paper sm:px-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/65">
          Total xG{' '}
          <span className="ml-1 font-mono text-lg font-medium tracking-[-0.05em] text-lime">
            {goals.totalXg.toFixed(2)}
          </span>
        </p>
        <p className="text-xs text-paper/70">
          Central band{' '}
          <span className="font-display text-sm font-bold text-lime">
            {goals.goalBand} goals
          </span>{' '}
          at {pct(goals.goalBandProb)}
        </p>
      </div>

      <div className="mt-5 rounded-2xl bg-secondary/65 p-4 sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h3 className="font-display text-lg font-extrabold tracking-[-0.03em]">
            Total goals distribution
          </h3>
          <p className="text-xs text-muted-foreground">
            Home + away goals, 0 to 5+
          </p>
        </div>

        <div
          className="mt-4 flex items-end gap-2 sm:gap-3"
          role="img"
          aria-label={`Total goals distribution: ${goals.totalGoalsDist
            .map((bucket) => `${bucket.label} goals ${pct(bucket.probability)}`)
            .join(', ')}`}
        >
          {goals.totalGoalsDist.map((bucket) => {
            const isPeak = bucket.probability === maxBucket
            return (
              <div key={bucket.label} className="flex min-w-0 flex-1 flex-col items-center">
                <span className="mb-1.5 font-mono text-[10px] font-medium leading-none text-ink">
                  {pct(bucket.probability)}
                </span>
                <div className="flex h-28 w-full items-end" aria-hidden="true">
                  <div
                    className={cn(
                      'w-full rounded-t-lg transition-[height]',
                      isPeak ? 'bg-lime ring-1 ring-inset ring-ink/15' : 'bg-ink/80',
                    )}
                    style={{
                      height: `${Math.max(8, Math.round((bucket.probability / maxBucket) * 100))}%`,
                    }}
                  />
                </div>
                <span className="mt-2 font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                  {bucket.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-secondary/65 p-4 sm:p-5">
          <h3 className="font-display text-lg font-extrabold tracking-[-0.03em]">
            Most likely scorelines
          </h3>
          <ul className="mt-4 space-y-3">
            {goals.topScorelines.map((score, index) => (
              <li
                key={`${score.home}-${score.away}`}
                className="grid grid-cols-[42px_minmax(0,1fr)_42px] items-center gap-2.5"
              >
                <span
                  className={cn(
                    'rounded-lg px-2 py-1 text-center font-mono text-xs font-medium leading-none',
                    index === 0 ? 'bg-ink text-lime' : 'bg-card text-ink',
                  )}
                >
                  {score.home}–{score.away}
                </span>
                <div className="h-1.5 overflow-hidden rounded-full bg-card">
                  <div
                    className={cn(
                      'h-full rounded-full',
                      index === 0 ? 'bg-ink' : 'bg-moss/45',
                    )}
                    style={{
                      width: `${Math.max(4, Math.round((score.probability / bestScoreProb) * 100))}%`,
                    }}
                  />
                </div>
                <span className="text-right font-mono text-[11px] font-medium text-ink">
                  {pct(score.probability)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
            Exact scores are low-probability by nature. The mode is a guide,
            not a prediction of the precise result.
          </p>
        </div>

        <div className="rounded-2xl bg-secondary/65 p-4 sm:p-5">
          <h3 className="font-display text-lg font-extrabold tracking-[-0.03em]">
            Goal lines at a glance
          </h3>
          <ul className="mt-4 space-y-3.5">
            {goalLines.map((line) => (
              <li key={line.label}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2 font-semibold text-ink">
                    {line.label}
                    {line.tone === 'plus1' ? (
                      <span className="rounded-full bg-lime px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-ink">
                        Plus 1
                      </span>
                    ) : null}
                  </span>
                  <span className="font-mono text-[13px] font-medium text-ink">
                    {pct(line.value)}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-card">
                  <div
                    className={cn(
                      'h-full rounded-full',
                      line.tone === 'plus1' ? 'bg-ink' : 'bg-moss/45',
                    )}
                    style={{
                      width: `${Math.max(3, Math.round(line.value * 100))}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
