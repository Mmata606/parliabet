import Link from 'next/link'
import { ArrowUpRight, Plus } from 'lucide-react'
import { formatKickoff, formatShortDate, pct } from '@/lib/format'
import type { EnrichedFixture } from '@/lib/types'
import { TeamLogo } from './team-logo'

export function PlusOneRail({
  fixtures,
  className,
}: {
  fixtures: EnrichedFixture[]
  className?: string
}) {
  if (!fixtures.length) return null

  return (
    <section
      id="plus-one"
      aria-labelledby="plus-one-title"
      className={`scroll-mt-40 overflow-hidden rounded-3xl bg-lime p-5 text-ink paper-shadow sm:p-6 lg:scroll-mt-28 ${className || ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/60">
            Plus 1 rule
          </p>
          <h2
            id="plus-one-title"
            className="mt-1.5 text-balance font-display text-[32px] font-extrabold leading-[0.95] tracking-[-0.055em]"
          >
            The second angle.
          </h2>
        </div>
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-lime">
          <Plus aria-hidden="true" className="size-5" />
        </span>
      </div>

      <p className="mt-3 text-pretty text-sm leading-relaxed text-ink/70">
        BTTS is always checked first. Clear 56% and it takes the Plus 1;
        otherwise the strongest secondary angle steps in.
      </p>

      <ul className="mt-5 space-y-2.5">
        {fixtures.map((fixture) => {
          const pick = fixture.prediction.plusOne
          const isBtts = fixture.prediction.plusOneRule === 'btts'
          return (
            <li key={fixture.id}>
              <Link
                href={`/match/${fixture.id}`}
                aria-label={`${fixture.home.name} versus ${fixture.away.name}: Plus 1 is ${pick.label} at ${pct(pick.probability)}. Open the full read.`}
                className="group block rounded-2xl border border-ink/10 bg-card/80 p-4 transition-all hover:-translate-y-0.5 hover:bg-card hover:shadow-[0_16px_30px_-22px_rgb(18_36_27/0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-lime"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                    {formatShortDate(fixture.dateKey)} · {formatKickoff(fixture.date)} SAST
                  </span>
                  <span className="font-mono text-[15px] font-medium leading-none tracking-[-0.04em] text-ink">
                    {pct(pick.probability)}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <span className="flex shrink-0 items-center">
                    <TeamLogo src={fixture.home.logo} name={fixture.home.name} size="sm" />
                    <TeamLogo
                      src={fixture.away.logo}
                      name={fixture.away.name}
                      size="sm"
                      className="-ml-1.5"
                    />
                  </span>
                  <p className="min-w-0 flex-1 truncate font-display text-[14px] font-bold leading-none tracking-[-0.02em] text-ink">
                    {fixture.home.shortName}{' '}
                    <span className="font-semibold text-muted-foreground">v</span>{' '}
                    {fixture.away.shortName}
                  </p>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
                  />
                </div>

                <p className="mt-3 text-balance font-display text-[18px] font-extrabold leading-tight tracking-[-0.035em] text-ink">
                  {pick.label}
                </p>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10">
                  <div
                    className="h-full rounded-full bg-ink"
                    style={{ width: `${Math.round(pick.probability * 100)}%` }}
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <span className="rounded-full bg-ink px-2 py-1 font-mono text-[8px] font-medium uppercase tracking-[0.12em] text-lime">
                    {isBtts ? 'BTTS cleared 56%' : 'Fallback angle'}
                  </span>
                  <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                    Plus 1
                  </span>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>

      <p className="mt-4 text-[11px] leading-relaxed text-ink/60">
        No Plus 1 here repeats the banker. These are secondary probabilities,
        not guarantees.
      </p>
    </section>
  )
}
