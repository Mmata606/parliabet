import { FORM_WINDOW, type TeamHistoryPoint } from '@/lib/engine'
import { formatDays, formatDecimal, formatPpg } from '@/lib/format'
import type { BoardAnalysis } from '@/lib/queries'
import { cn } from '@/lib/utils'

const RESULT_STYLE: Record<TeamHistoryPoint['result'], string> = {
  W: 'bg-home/15 text-home',
  D: 'bg-draw/15 text-draw',
  L: 'bg-warn/15 text-warn',
}

function FormRun({ history }: { history: TeamHistoryPoint[] }) {
  const recent = history.slice(-FORM_WINDOW)
  if (recent.length === 0) {
    return <span className="text-muted-foreground">No matches yet</span>
  }
  return (
    <span className="inline-flex flex-wrap justify-end gap-1">
      {recent.map((point) => (
        <span
          key={point.matchId}
          title={`${point.venue === 'home' ? 'H' : 'A'} ${point.goalsFor}–${point.goalsAgainst} v ${point.opponent}`}
          className={cn(
            'inline-flex h-5 w-5 items-center justify-center rounded-sm font-mono text-[11px] font-medium',
            RESULT_STYLE[point.result],
          )}
        >
          {point.result}
        </span>
      ))}
    </span>
  )
}

export function IndicatorSnapshot({
  analysis,
  homeHistory,
  awayHistory,
}: {
  analysis: BoardAnalysis
  homeHistory: TeamHistoryPoint[]
  awayHistory: TeamHistoryPoint[]
}) {
  const { match, snapshot } = analysis
  const { elo, goalStrength, form, rest } = snapshot

  const rows = [
    {
      label: 'Elo rating',
      hint: 'Start 1500 · K 20 · +60 home advantage',
      home: formatDecimal(elo.home, 0),
      away: formatDecimal(elo.away, 0),
    },
    {
      label: 'Attack strength',
      hint: 'Multiplier on goals scored · start 1.00',
      home: formatDecimal(goalStrength.home.attack),
      away: formatDecimal(goalStrength.away.attack),
    },
    {
      label: 'Defence strength',
      hint: 'Multiplier on goals conceded · above 1.00 is stingier',
      home: formatDecimal(goalStrength.home.defence),
      away: formatDecimal(goalStrength.away.defence),
    },
    {
      label: 'Form',
      hint: 'Points per game, last five league matches',
      home: formatPpg(form.home),
      away: formatPpg(form.away),
    },
    {
      label: 'Rest',
      hint: 'Days since the previous recorded match',
      home: formatDays(rest.home),
      away: formatDays(rest.away),
    },
  ]

  return (
    <section aria-labelledby="snapshot-heading" className="panel overflow-hidden rounded-lg">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
        <h2
          id="snapshot-heading"
          className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase"
        >
          Indicator snapshot
        </h2>
        <span className="font-mono text-[11px] text-muted-foreground">Values at kickoff</span>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">
            Pre-match indicator values for {match.homeTeam} and {match.awayTeam}
          </caption>
          <thead>
            <tr className="border-b border-border">
              <th
                scope="col"
                className="px-5 py-2.5 text-left font-mono text-[10px] font-normal tracking-[0.14em] text-muted-foreground uppercase"
              >
                Indicator
              </th>
              <th
                scope="col"
                className="px-3 py-2.5 text-right text-xs font-medium text-home"
              >
                {match.homeTeam}
              </th>
              <th
                scope="col"
                className="px-5 py-2.5 text-right text-xs font-medium text-away"
              >
                {match.awayTeam}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-border/60">
                <th scope="row" className="px-5 py-3 text-left align-top text-sm font-medium">
                  {row.label}
                  <span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">
                    {row.hint}
                  </span>
                </th>
                <td className="px-3 py-3 text-right align-top font-mono text-sm text-foreground tabular">
                  {row.home}
                </td>
                <td className="px-5 py-3 text-right align-top font-mono text-sm text-foreground tabular">
                  {row.away}
                </td>
              </tr>
            ))}
            <tr>
              <th scope="row" className="px-5 py-3 text-left align-top text-sm font-medium">
                Recent form
                <span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">
                  Last five results, oldest to newest
                </span>
              </th>
              <td className="px-3 py-3 text-right align-top text-xs">
                <FormRun history={homeHistory} />
              </td>
              <td className="px-5 py-3 text-right align-top text-xs">
                <FormRun history={awayHistory} />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="border-t border-border px-5 py-3 text-[11px] leading-relaxed text-muted-foreground">
        League goal averages before kickoff: {formatDecimal(goalStrength.leagueHomeAvg)} home ·{' '}
        {formatDecimal(goalStrength.leagueAwayAvg)} away. Form and rest are shown for context; the
        probability calculation uses Elo and goal strength only.
      </p>
    </section>
  )
}
