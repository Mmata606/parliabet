import type { Metadata } from 'next'
import Link from 'next/link'
import { MyBetsLedger } from '@/components/my-bets-ledger'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { pct } from '@/lib/format'
import { getLedger } from '@/lib/ledger'
import { cn } from '@/lib/utils'

export const revalidate = 120

export const metadata: Metadata = {
  title: 'My bets — every pick, on the record',
  description:
    'The Parliabet ledger: every banker and Plus 1 on the card tracked at a flat one-unit stake, with open picks at fair odds and settled picks graded against the final score.',
}

function signed(value: number, digits = 2): string {
  if (Math.abs(value) < 0.0005) return (0).toFixed(digits)
  return `${value > 0 ? '+' : '−'}${Math.abs(value).toFixed(digits)}`
}

const SPLITS = [
  { key: 'banker', label: 'Banker', chip: 'bg-ink text-lime' },
  { key: 'plus1', label: 'Plus 1', chip: 'bg-lime text-ink' },
] as const

export default async function MyBetsPage() {
  const ledger = await getLedger()
  const { summary } = ledger
  const gradedCount = summary.all.count

  const stats = [
    {
      label: 'Open bets',
      value: String(ledger.open.length),
      sub: 'on the card now',
    },
    {
      label: 'Settled bets',
      value: String(gradedCount),
      sub: gradedCount ? 'graded at full time' : 'none graded yet',
    },
    {
      label: 'Hit rate',
      value: gradedCount ? pct(summary.all.hitRate) : '—',
      sub: gradedCount ? `model expected ${pct(summary.all.expected)}` : 'needs graded picks',
    },
    {
      label: 'Units',
      value: gradedCount ? `${signed(summary.all.units)} u` : '—',
      sub: gradedCount ? `ROI ${signed(summary.all.roi * 100, 1)}%` : 'flat 1.00 u stake',
    },
  ]

  return (
    <>
      <SiteHeader />
      <main>
        <div className="mx-auto max-w-[1180px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7">
          <div className="turf-stripes overflow-hidden rounded-[28px] bg-ink p-6 text-paper paper-shadow sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
                My bets
              </p>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/55">
                Flat 1.00 u · fair odds · PBL 2.4
              </span>
            </div>
            <h1 className="mt-5 max-w-3xl text-balance font-display text-[clamp(2.3rem,5vw,4.2rem)] font-extrabold leading-[0.92] tracking-[-0.06em]">
              Every pick, on the record.
            </h1>
            <p className="mt-4 max-w-2xl text-pretty text-sm leading-relaxed text-paper/70 sm:text-base">
              Each fixture on the card carries two tracked picks — the straight-result
              banker and its Plus 1. Open bets show the model&apos;s fair price before
              kick-off; settled bets show what happened at the final whistle. Flat one
              unit, no bookmaker margin.
            </p>

            <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-paper/12 bg-paper/[0.06] px-4 py-3.5"
                >
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-paper/50">
                    {stat.label}
                  </p>
                  <p className="mt-2 font-display text-[28px] font-extrabold leading-none tracking-[-0.05em] text-paper">
                    {stat.value}
                  </p>
                  <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.08em] text-paper/50">
                    {stat.sub}
                  </p>
                </div>
              ))}
            </div>

            <Link
              href="/#fixtures"
              prefetch={false}
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-paper/20 px-4 py-2 text-xs font-bold text-paper transition-colors hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
            >
              Back to the matchday card
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-1 items-start gap-5 pb-12 lg:grid-cols-12 lg:gap-6">
            <div className="min-w-0 lg:col-span-8">
              <MyBetsLedger data={ledger} />
            </div>

            <aside
              aria-label="Ledger notes"
              className="flex min-w-0 flex-col gap-5 lg:col-span-4"
            >
              <section
                aria-labelledby="split-title"
                className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Split
                </p>
                <h2
                  id="split-title"
                  className="mt-1.5 text-balance font-display text-[24px] font-extrabold leading-none tracking-[-0.045em] text-ink"
                >
                  Banker against Plus 1.
                </h2>

                <div className="mt-5 flex flex-col gap-4">
                  {SPLITS.map(({ key, label, chip }) => {
                    const split = summary[key]
                    const wonShare = split.count ? split.won / split.count : 0
                    return (
                      <div key={key}>
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={cn(
                              'inline-flex h-6 items-center rounded-full px-2.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em]',
                              chip,
                            )}
                          >
                            {label}
                          </span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {split.won}–{split.lost} · {signed(split.units)} u
                          </span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full rounded-full bg-ink"
                            style={{ width: `${Math.round(wonShare * 100)}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex justify-between font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                          <span>
                            Hit {split.count ? pct(split.hitRate) : '—'}
                          </span>
                          <span>
                            Expected {split.count ? pct(split.expected) : '—'}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>

              <section
                aria-labelledby="rules-title"
                className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  How it settles
                </p>
                <h2
                  id="rules-title"
                  className="mt-1.5 text-balance font-display text-[24px] font-extrabold leading-none tracking-[-0.045em] text-ink"
                >
                  The ledger rules.
                </h2>
                <ul className="mt-4 flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground">
                  <li>
                    <span className="font-semibold text-ink">Two picks a game.</span>{' '}
                    The banker is the model&apos;s straight 1X2 lean; the Plus 1 is
                    BTTS if it clears 56%, otherwise the strongest secondary angle.
                  </li>
                  <li>
                    <span className="font-semibold text-ink">Fair odds, flat stake.</span>{' '}
                    Every pick is staked at 1.00 u. Fair odds are 1 ÷ probability, so a
                    win returns the odds and a loss costs the unit.
                  </li>
                  <li>
                    <span className="font-semibold text-ink">Grading.</span> Open bets
                    are fixtures still to kick off or in play. Settled bets are graded
                    against the final score and shown with the scoreline.
                  </li>
                  <li>
                    <span className="font-semibold text-ink">Read it for form.</span>{' '}
                    Settled rows re-run the current ratings over the past week&apos;s
                    completed fixtures, so they read recent results — not a tracked
                    staking history.
                  </li>
                </ul>
              </section>
            </aside>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
