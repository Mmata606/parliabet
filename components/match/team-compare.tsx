import { ordinal } from '@/lib/format'
import type { EnrichedFixture } from '@/lib/types'
import { cn } from '@/lib/utils'

type CompareRow = {
  metric: string
  home: string
  away: string
  homeRaw: number
  awayRaw: number
  better: 'higher' | 'lower' | 'none'
}

export function TeamCompare({ fixture }: { fixture: EnrichedFixture }) {
  const { home, away, prediction } = fixture
  const homeGf = home.gf / Math.max(1, home.played)
  const homeGa = home.ga / Math.max(1, home.played)
  const awayGf = away.gf / Math.max(1, away.played)
  const awayGa = away.ga / Math.max(1, away.played)

  const rows: CompareRow[] = [
    {
      metric: 'League rank',
      home: ordinal(home.rank),
      away: ordinal(away.rank),
      homeRaw: home.rank,
      awayRaw: away.rank,
      better: 'lower',
    },
    {
      metric: 'Points',
      home: String(home.points),
      away: String(away.points),
      homeRaw: home.points,
      awayRaw: away.points,
      better: 'higher',
    },
    {
      metric: 'Goals / game',
      home: homeGf.toFixed(2),
      away: awayGf.toFixed(2),
      homeRaw: homeGf,
      awayRaw: awayGf,
      better: 'higher',
    },
    {
      metric: 'Conceded / game',
      home: homeGa.toFixed(2),
      away: awayGa.toFixed(2),
      homeRaw: homeGa,
      awayRaw: awayGa,
      better: 'lower',
    },
    {
      metric: 'Form (last 5)',
      home: `${prediction.homeMetrics.formPoints} / 15`,
      away: `${prediction.awayMetrics.formPoints} / 15`,
      homeRaw: prediction.homeMetrics.formPoints,
      awayRaw: prediction.awayMetrics.formPoints,
      better: 'higher',
    },
    {
      metric: 'PBL overall',
      home: String(prediction.homeMetrics.overallRating),
      away: String(prediction.awayMetrics.overallRating),
      homeRaw: prediction.homeMetrics.overallRating,
      awayRaw: prediction.awayMetrics.overallRating,
      better: 'higher',
    },
    {
      metric: 'PBL attack',
      home: String(prediction.homeMetrics.attackRating),
      away: String(prediction.awayMetrics.attackRating),
      homeRaw: prediction.homeMetrics.attackRating,
      awayRaw: prediction.awayMetrics.attackRating,
      better: 'higher',
    },
    {
      metric: 'PBL defence',
      home: String(prediction.homeMetrics.defenceRating),
      away: String(prediction.awayMetrics.defenceRating),
      homeRaw: prediction.homeMetrics.defenceRating,
      awayRaw: prediction.awayMetrics.defenceRating,
      better: 'higher',
    },
    {
      metric: 'Pressure index',
      home: String(prediction.homeMetrics.urgency),
      away: String(prediction.awayMetrics.urgency),
      homeRaw: prediction.homeMetrics.urgency,
      awayRaw: prediction.awayMetrics.urgency,
      better: 'none',
    },
  ]

  return (
    <section
      aria-labelledby="compare-title"
      className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 lg:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Tale of the tape
          </p>
          <h2
            id="compare-title"
            className="mt-2 text-balance font-display text-3xl font-extrabold leading-[0.96] tracking-[-0.05em] sm:text-[38px]"
          >
            Team comparison.
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-ink/15 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          {fixture.leagueShortName}
        </span>
      </div>

      <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
        PBL attack, defence and overall are rated out of 100. The stronger
        side in each row is marked; pressure is shown without a good or bad
        label because urgency can cut both ways.
      </p>

      <table className="mt-6 w-full table-fixed border-collapse">
        <caption className="sr-only">
          {fixture.home.name} and {fixture.away.name} compared on league
          position, scoring, form and Parliabet ratings
        </caption>
        <thead>
          <tr>
            <th
              scope="col"
              className="w-[34%] border-b border-ink/15 pb-3 text-left font-display text-base font-extrabold tracking-[-0.02em] text-ink"
            >
              {fixture.home.shortName}
            </th>
            <th
              scope="col"
              className="w-[32%] border-b border-ink/15 pb-3 text-center font-mono text-[9px] font-normal uppercase tracking-[0.12em] text-muted-foreground"
            >
              Metric
            </th>
            <th
              scope="col"
              className="w-[34%] border-b border-ink/15 pb-3 text-right font-display text-base font-extrabold tracking-[-0.02em] text-ink"
            >
              {fixture.away.shortName}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const equal = row.homeRaw === row.awayRaw
            const homeBetter =
              !equal &&
              row.better !== 'none' &&
              (row.better === 'higher'
                ? row.homeRaw > row.awayRaw
                : row.homeRaw < row.awayRaw)
            const awayBetter =
              !equal &&
              row.better !== 'none' &&
              (row.better === 'higher'
                ? row.awayRaw > row.homeRaw
                : row.awayRaw < row.homeRaw)

            return (
              <tr key={row.metric} className="border-b border-ink/10 last:border-b-0">
                <td className="py-2.5 pr-2 align-middle">
                  <span
                    className={cn(
                      'inline-flex min-w-[58px] justify-center rounded-lg px-2.5 py-1.5 font-mono text-[13px] font-medium leading-none tracking-[-0.03em] sm:justify-start',
                      homeBetter ? 'bg-lime text-ink' : 'text-ink/80',
                    )}
                  >
                    {row.home}
                  </span>
                </td>
                <th
                  scope="row"
                  className="px-1 py-2.5 text-center align-middle text-[11px] font-medium leading-tight text-muted-foreground sm:text-xs"
                >
                  {row.metric}
                </th>
                <td className="py-2.5 pl-2 text-right align-middle">
                  <span
                    className={cn(
                      'inline-flex min-w-[58px] justify-center rounded-lg px-2.5 py-1.5 font-mono text-[13px] font-medium leading-none tracking-[-0.03em] sm:justify-end',
                      awayBetter ? 'bg-lime text-ink' : 'text-ink/80',
                    )}
                  >
                    {row.away}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
        Parliabet ratings are built from ESPN table output and season form.
        They are not Sofascore ratings; that feed is not connected to this
        deployment.
      </p>
    </section>
  )
}
