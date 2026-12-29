import { FormDots } from '@/components/form-dots'
import type { IndicatorSnapshot as IndicatorValues, TeamHistoryPoint } from '@/lib/engine'
import { cn } from '@/lib/utils'

type IndicatorRow = {
  key: string
  label: string
  hint: string
  home: number | null
  away: number | null
  format: (value: number) => string
  better: 'higher' | 'none'
}

function formatPpg(value: number) {
  return value.toFixed(2)
}

function formatDays(value: number) {
  return value === 0 ? 'Same day' : `${value}d`
}

function ValueCell({ value, leading }: { value: string; leading: boolean }) {
  return (
    <td className="py-3 pl-2 text-right align-top">
      <span
        className={cn(
          'inline-flex min-w-[54px] justify-end rounded-lg px-2 py-1.5 font-mono text-[13px] font-medium leading-none tracking-[-0.03em] tabular sm:min-w-[62px]',
          leading ? 'bg-lime text-ink' : 'text-ink/80',
        )}
      >
        {value}
      </span>
    </td>
  )
}

function FormRun({ history }: { history: TeamHistoryPoint[] }) {
  const run = history
    .slice(-5)
    .map((point) => point.result)
    .join('')

  if (!run) {
    return <span className="text-[11px] text-muted-foreground">No matches yet</span>
  }

  return <FormDots form={run} size="sm" className="justify-end" />
}

export function IndicatorSnapshot({
  homeName,
  awayName,
  leagueName,
  snapshot,
  homeHistory,
  awayHistory,
}: {
  homeName: string
  awayName: string
  leagueName: string
  snapshot: IndicatorValues
  homeHistory: TeamHistoryPoint[]
  awayHistory: TeamHistoryPoint[]
}) {
  const { elo, goalStrength, form, rest } = snapshot

  const rows: IndicatorRow[] = [
    {
      key: 'elo',
      label: 'Elo rating',
      hint: 'Start 1500 · K 20 · +60 for the home side',
      home: elo.home,
      away: elo.away,
      format: (value) => Math.round(value).toString(),
      better: 'higher',
    },
    {
      key: 'attack',
      label: 'Attack strength',
      hint: 'Multiplier on goals scored · starts at 1.00',
      home: goalStrength.home.attack,
      away: goalStrength.away.attack,
      format: (value) => value.toFixed(2),
      better: 'higher',
    },
    {
      key: 'defence',
      label: 'Defence strength',
      hint: 'Multiplier on goals conceded · above 1.00 is stingier',
      home: goalStrength.home.defence,
      away: goalStrength.away.defence,
      format: (value) => value.toFixed(2),
      better: 'higher',
    },
    {
      key: 'form',
      label: 'Form',
      hint: 'Points per game, last five league matches',
      home: form.home,
      away: form.away,
      format: formatPpg,
      better: 'higher',
    },
    {
      key: 'rest',
      label: 'Rest',
      hint: 'Days since the previous league match',
      home: rest.home,
      away: rest.away,
      format: formatDays,
      better: 'none',
    },
  ]

  return (
    <section
      id="indicators"
      aria-labelledby="indicators-title"
      className="scroll-mt-32 rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 lg:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Under the hood
          </p>
          <h2
            id="indicators-title"
            className="mt-2 max-w-2xl text-balance font-display text-3xl font-extrabold leading-[0.96] tracking-[-0.05em] sm:text-[38px]"
          >
            The indicators behind the call.
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-ink/15 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          Values at kickoff
        </span>
      </div>

      <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
        Four indicators, read at kickoff. Elo and goal strength feed the Parliabet probabilities;
        form and rest sit alongside as context and do not move the number.
      </p>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full border-collapse">
          <caption className="sr-only">
            Indicator values at kickoff for {homeName} and {awayName}
          </caption>
          <thead>
            <tr className="border-b border-ink/15">
              <th
                scope="col"
                className="pb-3 pr-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.14em] text-muted-foreground"
              >
                Indicator
              </th>
              <th
                scope="col"
                className="pb-3 pl-2 text-right font-display text-sm font-extrabold tracking-[-0.02em] text-ink sm:text-base"
              >
                {homeName}
              </th>
              <th
                scope="col"
                className="pb-3 pl-2 text-right font-display text-sm font-extrabold tracking-[-0.02em] text-ink sm:text-base"
              >
                {awayName}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const bothKnown = row.home !== null && row.away !== null
              const equal = bothKnown && row.home === row.away
              const homeLeads =
                bothKnown &&
                !equal &&
                row.better === 'higher' &&
                (row.home as number) > (row.away as number)
              const awayLeads =
                bothKnown &&
                !equal &&
                row.better === 'higher' &&
                (row.away as number) > (row.home as number)

              return (
                <tr key={row.key} className="border-b border-ink/10 last:border-b-0">
                  <th scope="row" className="py-3 pr-3 text-left align-top">
                    <span className="block text-[13px] font-semibold text-ink sm:text-sm">
                      {row.label}
                    </span>
                    <span className="mt-0.5 block text-pretty text-[11px] font-normal leading-snug text-muted-foreground">
                      {row.hint}
                    </span>
                  </th>
                  <ValueCell
                    value={row.home === null ? '—' : row.format(row.home)}
                    leading={homeLeads}
                  />
                  <ValueCell
                    value={row.away === null ? '—' : row.format(row.away)}
                    leading={awayLeads}
                  />
                </tr>
              )
            })}
            <tr>
              <th scope="row" className="py-3 pr-3 text-left align-top">
                <span className="block text-[13px] font-semibold text-ink sm:text-sm">
                  Recent form
                </span>
                <span className="mt-0.5 block text-pretty text-[11px] font-normal leading-snug text-muted-foreground">
                  Last five league results, oldest to newest
                </span>
              </th>
              <td className="py-3.5 pl-2 text-right align-top">
                <FormRun history={homeHistory} />
              </td>
              <td className="py-3.5 pl-2 text-right align-top">
                <FormRun history={awayHistory} />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
        League goal averages before kickoff: {goalStrength.leagueHomeAvg.toFixed(2)} home ·{' '}
        {goalStrength.leagueAwayAvg.toFixed(2)} away. {leagueName} results are replayed in date
        order and every fixture is read before same-day scores are applied, so the snapshot only
        uses matches played before kickoff.
      </p>
    </section>
  )
}

export function IndicatorsUnavailable() {
  return (
    <section
      id="indicators"
      aria-labelledby="indicators-title"
      className="scroll-mt-32 rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 lg:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Under the hood
          </p>
          <h2
            id="indicators-title"
            className="mt-2 max-w-2xl text-balance font-display text-3xl font-extrabold leading-[0.96] tracking-[-0.05em] sm:text-[38px]"
          >
            The indicators behind the call.
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-ink/15 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          Unavailable
        </span>
      </div>
      <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
        League results could not be loaded just now, so the Elo, goal strength, form and rest
        snapshot cannot be calculated for this fixture. The Parliabet read above still stands on
        the season table — refresh in a minute to see the indicators.
      </p>
    </section>
  )
}
