import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import {
  formatKickoff,
  formatLongDate,
  pct,
} from '@/lib/format'
import type { EnrichedFixture } from '@/lib/types'
import { TeamLogo } from './team-logo'

export function TopPickCard({
  fixture,
  className,
}: {
  fixture: EnrichedFixture
  className?: string
}) {
  const { prediction } = fixture
  const { banker, plusOne, goals } = prediction

  return (
    <aside
      aria-labelledby="top-pick-title"
      className={`relative flex min-w-0 flex-col overflow-hidden rounded-[28px] bg-ink p-6 text-paper paper-shadow sm:p-7 ${className || ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
            Top pick · model&apos;s banker
          </p>
          <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-paper/55">
            Strongest straight result on the card
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-paper/20 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-paper/70">
          {prediction.version}
        </span>
      </div>

      <div className="mt-7 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <TeamLogo src={fixture.home.logo} name={fixture.home.name} size="xl" />
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-paper/45">
            v
          </span>
          <TeamLogo src={fixture.away.logo} name={fixture.away.name} size="xl" />
        </div>
        <div className="text-right font-mono text-[10px] uppercase leading-relaxed tracking-[0.08em] text-paper/60">
          <span className="block">{formatLongDate(fixture.dateKey)}</span>
          <span className="block">{formatKickoff(fixture.date)} SAST</span>
        </div>
      </div>

      <h2
        id="top-pick-title"
        aria-label={`${fixture.home.shortName} versus ${fixture.away.shortName}`}
        className="mt-4 text-balance font-display text-[34px] font-extrabold leading-[0.94] tracking-[-0.055em] text-paper sm:text-[40px]"
      >
        {fixture.home.shortName}{' '}
        <span className="font-semibold text-paper/45">vs</span>{' '}
        {fixture.away.shortName}
      </h2>
      <p className="mt-2 text-sm text-paper/60">
        {fixture.leagueShortName} · {fixture.venue || fixture.city || 'Matchday'}
      </p>

      <div className="mt-6 border-t border-dashed border-paper/20 pt-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
          Banker · straight win
        </p>
        <div className="mt-2 flex items-end justify-between gap-3">
          <p className="text-balance font-display text-[26px] font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-[30px]">
            {banker.label}
          </p>
          <p className="shrink-0 font-mono text-[32px] font-medium leading-none tracking-[-0.07em] text-lime">
            {pct(banker.probability)}
          </p>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper/10">
          <div
            className="h-full rounded-full bg-lime"
            style={{ width: `${Math.round(banker.probability * 100)}%` }}
          />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-lime p-4 text-ink">
        <div className="min-w-0">
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/60">
            Plus 1 · {prediction.plusOneRule === 'btts' ? 'BTTS-first' : 'fallback angle'}
          </p>
          <p className="mt-1 text-balance font-display text-lg font-extrabold leading-tight tracking-[-0.03em]">
            {plusOne.label}
          </p>
        </div>
        <p className="shrink-0 font-mono text-2xl font-medium leading-none tracking-[-0.06em]">
          {pct(plusOne.probability)}
        </p>
      </div>

      <div className="mt-5 flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-paper/50">
            Most likely score
          </p>
          <p className="mt-1 font-display text-[32px] font-extrabold leading-none tracking-[-0.055em]">
            {goals.predictedHome}–{goals.predictedAway}
          </p>
        </div>
        <Link
          href={`/match/${fixture.id}`}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-paper px-4 text-sm font-bold text-ink transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          Full read
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </div>

      <p className="mt-auto border-t border-paper/10 pt-5 text-[11px] leading-relaxed text-paper/55">
        Highest straight-result probability across the modelled window. This
        is a probability, not a guarantee.
      </p>
    </aside>
  )
}
