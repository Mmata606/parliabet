import { pct } from '@/lib/format'
import type { EnrichedFixture, MarketGroup } from '@/lib/types'
import { cn } from '@/lib/utils'

const GROUPS: { group: MarketGroup; title: string; note: string }[] = [
  {
    group: 'Result',
    title: 'Match result & insurance',
    note: 'Straight win, double chance and draw no bet.',
  },
  {
    group: 'Goals',
    title: 'Goals & both teams',
    note: 'Total goals lines, BTTS and team goal markets.',
  },
  {
    group: 'First half',
    title: 'First-half markets',
    note: 'A 44% first-half goal share with low-score correlation.',
  },
  {
    group: 'Scoreline',
    title: 'Correct score',
    note: 'The three most likely scorelines in the matrix.',
  },
]

export function MarketBoard({ fixture }: { fixture: EnrichedFixture }) {
  const rows = fixture.prediction.markets

  return (
    <section
      aria-labelledby="markets-title"
      className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 lg:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Every market
          </p>
          <h2
            id="markets-title"
            className="mt-2 text-balance font-display text-3xl font-extrabold leading-[0.96] tracking-[-0.05em] sm:text-[38px]"
          >
            The full price board.
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-ink/15 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          {rows.length} markets
        </span>
      </div>

      <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
        One score matrix, every line. Fair price is{' '}
        <span className="font-mono text-[12px] text-ink">1 ÷ probability</span>{' '}
        — it excludes bookmaker margin and is not a quote.
      </p>

      <div className="mt-7 space-y-8">
        {GROUPS.map(({ group, title, note }) => {
          const groupRows = rows.filter((row) => row.group === group)
          if (!groupRows.length) return null

          return (
            <div key={group}>
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-ink/15 pb-2.5">
                <h3 className="font-display text-xl font-extrabold tracking-[-0.035em]">
                  {title}
                </h3>
                <p className="text-xs text-muted-foreground">{note}</p>
              </div>

              <table className="w-full border-collapse text-left">
                <caption className="sr-only">
                  {title}: Parliabet model probabilities and fair prices
                </caption>
                <thead className="hidden sm:table-header-group">
                  <tr className="border-b border-ink/10 font-mono text-[9px] uppercase tracking-[0.11em] text-muted-foreground">
                    <th scope="col" className="w-[44%] py-2.5 font-normal">
                      Market
                    </th>
                    <th scope="col" className="w-[28%] py-2.5 pl-4 font-normal">
                      Model probability
                    </th>
                    <th
                      scope="col"
                      className="w-[14%] py-2.5 text-right font-normal"
                    >
                      Chance
                    </th>
                    <th
                      scope="col"
                      className="w-[14%] py-2.5 text-right font-normal"
                    >
                      Fair price
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {groupRows.map((row) => {
                    const isBanker = row.highlight === 'banker'
                    const isPlusOne = row.highlight === 'plus1'
                    return (
                      <tr
                        key={`${row.group}-${row.label}`}
                        className="border-b border-ink/10 last:border-b-0"
                      >
                        <th
                          scope="row"
                          className="py-3 pr-2 align-middle text-sm font-semibold leading-snug text-ink"
                        >
                          <span className="flex flex-wrap items-center gap-1.5">
                            {row.label}
                            {isBanker ? (
                              <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[8px] font-medium uppercase tracking-[0.1em] text-lime">
                                Banker
                              </span>
                            ) : null}
                            {isPlusOne ? (
                              <span className="rounded-full bg-lime px-2 py-0.5 font-mono text-[8px] font-medium uppercase tracking-[0.1em] text-ink">
                                Plus 1
                              </span>
                            ) : null}
                          </span>
                          <span className="mt-1 block font-mono text-[10px] font-normal text-muted-foreground sm:hidden">
                            Fair price {row.fairOdds.toFixed(2)}
                          </span>
                        </th>
                        <td className="hidden py-3 pl-4 align-middle sm:table-cell">
                          <div className="h-2 overflow-hidden rounded-full bg-secondary">
                            <div
                              className={cn(
                                'h-full rounded-full',
                                isBanker
                                  ? 'bg-ink'
                                  : isPlusOne
                                    ? 'bg-lime'
                                    : 'bg-moss/45',
                              )}
                              style={{
                                width: `${Math.max(2, Math.round(row.probability * 100))}%`,
                              }}
                            />
                          </div>
                        </td>
                        <td className="py-3 text-right align-middle font-mono text-sm font-medium tracking-[-0.04em] text-ink">
                          {pct(row.probability)}
                        </td>
                        <td className="hidden py-3 text-right align-middle font-mono text-xs text-muted-foreground sm:table-cell">
                          {row.fairOdds.toFixed(2)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )
        })}
      </div>
    </section>
  )
}
