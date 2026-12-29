import Link from 'next/link'
import { ArrowDown, ArrowDownRight } from 'lucide-react'
import type { EnrichedFixture, Matchweek } from '@/lib/types'
import { TopPickCard } from './top-pick-card'

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-lime'

export function Hero({
  matchweek,
  topPick,
  fixtureCount,
  leagueCount,
}: {
  matchweek: Matchweek
  topPick: EnrichedFixture | null
  fixtureCount: number
  leagueCount: number
}) {
  return (
    <section
      aria-labelledby="hero-title"
      className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="turf-stripes relative flex min-w-0 flex-col overflow-hidden rounded-[28px] bg-lime p-6 text-ink sm:p-8 lg:col-span-8 lg:p-10 xl:p-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-ink px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-lime"
              />
              Matchday desk
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink/60">
              {fixtureCount} fixtures · {leagueCount} competitions · {matchweek.dates.length} days
            </span>
          </div>

          <h1
            id="hero-title"
            className="mt-8 text-balance font-display text-[clamp(2.35rem,7.4vw,5.5rem)] font-extrabold leading-[0.9] tracking-[-0.065em] sm:mt-10"
          >
            <span className="block">Every fixture.</span>
            <span className="block">Every market.</span>
            <span className="block">One clear read.</span>
          </h1>

          <p className="mt-6 max-w-[36rem] text-pretty text-[15px] leading-relaxed text-ink/75 sm:text-lg">
            Straight win, draw no bet, goals, BTTS and more — modelled for
            every game on the card, with a Plus 1 second angle when the goals
            line demands it.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-2.5 sm:gap-3">
            <Link
              href="#fixtures"
              className={`inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-paper transition-transform hover:-translate-y-0.5 ${focusRing}`}
            >
              See the card
              <ArrowDownRight aria-hidden="true" className="size-4 text-lime" />
            </Link>
            <Link
              href="#model"
              className={`inline-flex h-12 items-center gap-2 rounded-full border border-ink/25 px-5 text-sm font-bold text-ink transition-colors hover:bg-ink hover:text-paper ${focusRing}`}
            >
              How the model works
              <ArrowDown aria-hidden="true" className="size-4" />
            </Link>
          </div>

          <dl className="mt-9 grid max-w-xl grid-cols-3 gap-3 border-t border-ink/20 pt-5 sm:gap-6">
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/55">
                Markets per game
              </dt>
              <dd className="mt-1.5 font-display text-2xl font-extrabold leading-none tracking-[-0.04em] sm:text-3xl">
                25
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/55">
                Goal engine
              </dt>
              <dd className="mt-1.5 font-display text-2xl font-extrabold leading-none tracking-[-0.04em] sm:text-3xl">
                Poisson
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/55">
                Plus 1 BTTS gate
              </dt>
              <dd className="mt-1.5 font-display text-2xl font-extrabold leading-none tracking-[-0.04em] sm:text-3xl">
                56%
              </dd>
            </div>
          </dl>
        </div>

        {topPick ? (
          <TopPickCard fixture={topPick} className="lg:col-span-4" />
        ) : (
          <div className="flex items-center justify-center rounded-[28px] bg-ink p-8 text-center text-sm leading-relaxed text-paper/70 lg:col-span-4">
            The live card is loading. Refresh in a moment for the model&apos;s
            top banker.
          </div>
        )}
      </div>
    </section>
  )
}
