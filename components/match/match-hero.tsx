import {
  formatKickoff,
  formatLongDate,
  ordinal,
  pct,
} from '@/lib/format'
import type { EnrichedFixture } from '@/lib/types'
import { cn } from '@/lib/utils'
import { FormDots } from '../form-dots'
import { TeamLogo } from '../team-logo'

export function MatchHero({ fixture }: { fixture: EnrichedFixture }) {
  const { prediction, home, away } = fixture
  const { banker, plusOne, goals } = prediction
  const isPre = fixture.status === 'pre'
  const isLive = fixture.status === 'in'
  const displayHome = isPre ? goals.predictedHome : (fixture.homeScore ?? 0)
  const displayAway = isPre ? goals.predictedAway : (fixture.awayScore ?? 0)

  const cells = [
    {
      label: '1',
      team: home.shortName,
      value: prediction.homeWin,
      selected: banker.side === 'home',
    },
    {
      label: 'X',
      team: 'Draw',
      value: prediction.draw,
      selected: banker.side === 'draw',
    },
    {
      label: '2',
      team: away.shortName,
      value: prediction.awayWin,
      selected: banker.side === 'away',
    },
  ]

  return (
    <section
      aria-labelledby="match-title"
      className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12"
    >
      <div className="relative flex min-w-0 flex-col overflow-hidden rounded-[28px] bg-ink p-6 text-paper paper-shadow sm:p-8 lg:col-span-8 lg:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-paper/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
            {fixture.leagueCode} · {fixture.leagueShortName}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-paper/65">
            {formatLongDate(fixture.dateKey)} · {formatKickoff(fixture.date)} SAST
          </span>
        </div>

        <h1
          id="match-title"
          aria-label={`${home.shortName} versus ${away.shortName}`}
          className="mt-7 text-balance font-display text-[clamp(2.5rem,5.6vw,4.8rem)] font-extrabold leading-[0.9] tracking-[-0.065em] text-paper"
        >
          {home.shortName}{' '}
          <span className="font-semibold text-paper/35">vs</span>{' '}
          {away.shortName}
        </h1>

        <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-paper/65">
          <span>{fixture.venue || 'Venue to be confirmed'}</span>
          {fixture.city ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{fixture.city}</span>
            </>
          ) : null}
          {fixture.broadcast ? (
            <>
              <span aria-hidden="true">·</span>
              <span>TV: {fixture.broadcast}</span>
            </>
          ) : null}
        </p>

        <div className="mt-7 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-paper/10 bg-paper/10 sm:grid-cols-4">
          {[
            { label: 'Home xG', value: goals.homeXg.toFixed(2) },
            { label: 'Away xG', value: goals.awayXg.toFixed(2) },
            { label: 'Over 2.5', value: pct(prediction.over25) },
            { label: 'BTTS', value: pct(prediction.btts) },
          ].map((metric) => (
            <div key={metric.label} className="bg-ink px-4 py-3.5">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/55">
                {metric.label}
              </p>
              <p className="mt-1.5 font-display text-xl font-extrabold leading-none tracking-[-0.04em] text-paper">
                {metric.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-auto border-t border-paper/10 pt-6">
          {!isPre ? (
            <div className="mb-4 flex items-center justify-center gap-2 sm:hidden">
              <span className="rounded-xl bg-paper px-3 py-2 font-display text-xl font-extrabold leading-none tracking-[-0.04em] text-ink">
                {displayHome}–{displayAway}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-lime">
                {isLive ? (
                  <span
                    aria-hidden="true"
                    className="size-1.5 animate-pulse rounded-full bg-destructive"
                  />
                ) : null}
                {isLive
                  ? fixture.progress || fixture.statusDetail || 'Live'
                  : fixture.statusDetail || 'FT'}
              </span>
            </div>
          ) : null}

          <div className="grid grid-cols-2 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-5">
            <div className="order-1 flex min-w-0 items-center gap-2.5 sm:gap-3">
              <TeamLogo src={home.logo} name={home.name} size="md" />
              <div className="min-w-0">
                <p className="text-pretty font-display text-[15px] font-bold leading-tight tracking-[-0.02em] sm:text-lg">
                  {home.shortName}
                </p>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-paper/55">
                  {ordinal(home.rank)} · {home.points} pts
                </p>
                <FormDots form={home.form} size="sm" className="mt-1.5" />
              </div>
            </div>

            <div className="order-3 hidden text-center sm:order-2 sm:block">
              {isPre ? (
                <span className="inline-grid h-10 min-w-10 place-items-center rounded-full border border-paper/15 px-3 font-mono text-[10px] uppercase tracking-[0.12em] text-paper/65">
                  vs
                </span>
              ) : (
                <span className="inline-flex flex-col items-center gap-1.5">
                  <span className="rounded-xl bg-paper px-3 py-2 font-display text-xl font-extrabold leading-none tracking-[-0.04em] text-ink">
                    {displayHome}–{displayAway}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-lime">
                    {isLive ? (
                      <span
                        aria-hidden="true"
                        className="size-1.5 animate-pulse rounded-full bg-destructive"
                      />
                    ) : null}
                    {isLive
                      ? fixture.progress || fixture.statusDetail || 'Live'
                      : fixture.statusDetail || 'FT'}
                  </span>
                </span>
              )}
            </div>

            <div className="order-2 flex min-w-0 items-center justify-end gap-2.5 text-right sm:order-3 sm:gap-3">
              <div className="min-w-0">
                <p className="text-pretty font-display text-[15px] font-bold leading-tight tracking-[-0.02em] sm:text-lg">
                  {away.shortName}
                </p>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-paper/55">
                  {ordinal(away.rank)} · {away.points} pts
                </p>
                <FormDots form={away.form} size="sm" className="mt-1.5 justify-end" />
              </div>
              <TeamLogo src={away.logo} name={away.name} size="md" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-col rounded-[28px] bg-lime p-6 text-ink paper-shadow sm:p-7 lg:col-span-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/60">
              {isPre ? "Model's read" : isLive ? 'Live match read' : 'Full-time read'}
            </p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink/55">
              Risk band · {prediction.riskLabel.toLowerCase()}
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-ink/20 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-ink/70">
            {prediction.version}
          </span>
        </div>

        <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.14em] text-ink/55">
          {isPre ? 'Most likely score' : isLive ? 'Score in play' : 'Final score'}
        </p>
        <p className="mt-1 font-display text-[clamp(4rem,8vw,5.6rem)] font-extrabold leading-[0.82] tracking-[-0.075em]">
          {displayHome}–{displayAway}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-ink/70">
          {isPre
            ? `Expected goals ${goals.homeXg.toFixed(2)}–${goals.awayXg.toFixed(2)}. This exact score is the single most likely result at ${pct(goals.modeConfidence)}.`
            : `Pre-match call was ${goals.predictedHome}–${goals.predictedAway}, with expected goals ${goals.homeXg.toFixed(2)}–${goals.awayXg.toFixed(2)}.`}
        </p>

        <div
          className="mt-6 grid grid-cols-3 gap-1.5"
          aria-label="Straight result probabilities"
        >
          {cells.map((cell) => (
            <div
              key={cell.label}
              className={cn(
                'rounded-xl border px-2.5 py-2.5',
                cell.selected
                  ? 'border-ink bg-ink text-paper'
                  : 'border-ink/10 bg-card/45 text-ink',
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  title={cell.team}
                  className={cn(
                    'block truncate font-mono text-[9px] uppercase tracking-[0.12em]',
                    cell.selected ? 'text-lime' : 'text-muted-foreground',
                  )}
                >
                  {cell.label} · {cell.team}
                </span>
              </div>
              <span className="mt-1.5 block font-mono text-lg font-medium leading-none tracking-[-0.05em]">
                {pct(cell.value)}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-ink p-3.5 text-paper">
            <div className="min-w-0">
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-lime">
                Banker · straight win
              </p>
              <p className="mt-1 font-display text-[17px] font-extrabold leading-tight tracking-[-0.03em]">
                {banker.label}
              </p>
            </div>
            <p className="shrink-0 font-mono text-2xl font-medium leading-none tracking-[-0.06em] text-lime">
              {pct(banker.probability)}
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-card/60 p-3.5">
            <div className="min-w-0">
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/55">
                Plus 1 · {prediction.plusOneRule === 'btts' ? 'BTTS-first' : 'fallback angle'}
              </p>
              <p className="mt-1 text-balance font-display text-[17px] font-extrabold leading-tight tracking-[-0.03em]">
                {plusOne.label}
              </p>
            </div>
            <p className="shrink-0 font-mono text-2xl font-medium leading-none tracking-[-0.06em]">
              {pct(plusOne.probability)}
            </p>
          </div>
        </div>

        <p className="mt-auto pt-4 text-[11px] leading-relaxed text-ink/60">
          Every number is a probability from the match model, never a
          guarantee. Re-check confirmed lineups before acting on it.
        </p>
      </div>
    </section>
  )
}
