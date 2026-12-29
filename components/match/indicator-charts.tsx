'use client'

import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import type { TeamHistoryPoint } from '@/lib/engine'

type IndicatorChartsProps = {
  homeTeam: string
  awayTeam: string
  homeHistory: TeamHistoryPoint[]
  awayHistory: TeamHistoryPoint[]
}

type SeriesPoint = { date: string; home: number | null; away: number | null }

const WINDOW = 24

const shortDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})
const longDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

function formatShort(dateKey: string) {
  return shortDate.format(new Date(`${dateKey}T00:00:00.000Z`))
}

function formatLong(dateKey: string) {
  return longDate.format(new Date(`${dateKey}T00:00:00.000Z`))
}

function niceTicks(values: number[], step: number, reference: number): number[] {
  const lo = Math.min(reference, ...values)
  const hi = Math.max(reference, ...values)
  const start = Math.floor((lo - step * 0.25) / step) * step
  const end = Math.ceil((hi + step * 0.25) / step) * step
  const ticks: number[] = []
  for (let value = start; value <= end + step / 2; value += step) {
    ticks.push(Number(value.toFixed(4)))
  }
  return ticks
}

function buildSeries(
  homeHistory: TeamHistoryPoint[],
  awayHistory: TeamHistoryPoint[],
  pick: (point: TeamHistoryPoint) => number,
): SeriesPoint[] {
  const rows = new Map<string, SeriesPoint>()

  const add = (history: TeamHistoryPoint[], side: 'home' | 'away') => {
    for (const point of history.slice(-WINDOW)) {
      const row = rows.get(point.date) ?? { date: point.date, home: null, away: null }
      row[side] = pick(point)
      rows.set(point.date, row)
    }
  }

  add(homeHistory, 'home')
  add(awayHistory, 'away')

  return Array.from(rows.values()).sort((a, b) => a.date.localeCompare(b.date))
}

function TrendChart({
  title,
  caption,
  data,
  config,
  reference,
  digits,
  tickStep,
  homeTeam,
  awayTeam,
}: {
  title: string
  caption: string
  data: SeriesPoint[]
  config: ChartConfig
  reference: number
  digits: number
  tickStep: number
  homeTeam: string
  awayTeam: string
}) {
  const values = data.flatMap((row) =>
    [row.home, row.away].filter((value): value is number => value !== null),
  )
  const ticks = niceTicks(values, tickStep, reference)

  return (
    <figure className="flex min-w-0 flex-col rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
      <figcaption>
        <h3 className="font-display text-xl font-extrabold tracking-[-0.035em]">{title}</h3>
        <p className="mt-1 text-pretty text-xs leading-relaxed text-muted-foreground">{caption}</p>
      </figcaption>

      <ChartContainer config={config} className="mt-4 aspect-auto h-48 w-full sm:h-56">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={28}
            tickFormatter={(value: string) => formatShort(value)}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={52}
            ticks={ticks}
            domain={[ticks[0], ticks[ticks.length - 1]]}
            interval={0}
            tickFormatter={(value: number) => value.toFixed(digits)}
          />
          <ReferenceLine y={reference} stroke="var(--moss)" strokeDasharray="4 4" strokeOpacity={0.5} />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                indicator="line"
                labelFormatter={(value) => formatLong(String(value))}
                formatter={(value, name) => (
                  <div className="flex w-full items-center justify-between gap-4">
                    <span className="text-muted-foreground">
                      {name === 'home' ? homeTeam : awayTeam}
                    </span>
                    <span className="font-mono text-foreground tabular">
                      {typeof value === 'number' ? value.toFixed(2) : String(value)}
                    </span>
                  </div>
                )}
              />
            }
          />
          <Line
            dataKey="home"
            type="monotone"
            stroke="var(--color-home)"
            strokeWidth={2}
            dot={false}
            connectNulls
            isAnimationActive={false}
          />
          <Line
            dataKey="away"
            type="monotone"
            stroke="var(--color-away)"
            strokeWidth={2}
            dot={false}
            connectNulls
            isAnimationActive={false}
          />
        </LineChart>
      </ChartContainer>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-0.5 w-4 rounded bg-ink" />
          <span className="font-semibold text-ink">{homeTeam}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-0.5 w-4 rounded bg-coral" />
          <span className="font-semibold text-ink">{awayTeam}</span>
        </span>
        <span className="ml-auto font-mono">dashed = {reference}</span>
      </div>
    </figure>
  )
}

export function IndicatorCharts({
  homeTeam,
  awayTeam,
  homeHistory,
  awayHistory,
}: IndicatorChartsProps) {
  const hasHistory = homeHistory.length > 0 || awayHistory.length > 0

  const baseConfig: ChartConfig = {
    home: { label: homeTeam, color: 'var(--ink)' },
    away: { label: awayTeam, color: 'var(--coral)' },
  }

  return (
    <section id="indicator-trends" aria-labelledby="indicator-trends-title" className="scroll-mt-32">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Indicator trends
          </p>
          <h2
            id="indicator-trends-title"
            className="mt-2 text-balance font-display text-3xl font-extrabold leading-[0.96] tracking-[-0.05em] sm:text-[38px]"
          >
            How the numbers moved.
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-ink/15 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          Last 24 league matches
        </span>
      </div>

      {hasHistory ? (
        <div className="mt-5 flex flex-col gap-4">
          <TrendChart
            title="Elo rating"
            caption="Rating after each recorded league match; the dashed line is the 1500 starting rating."
            data={buildSeries(homeHistory, awayHistory, (point) => point.elo)}
            config={baseConfig}
            reference={1500}
            digits={0}
            tickStep={25}
            homeTeam={homeTeam}
            awayTeam={awayTeam}
          />
          <div className="grid min-w-0 gap-4 md:grid-cols-2">
            <TrendChart
              title="Attack strength"
              caption="Multiplier on goals scored. Starts at 1.00; the dashed line is par."
              data={buildSeries(homeHistory, awayHistory, (point) => point.attack)}
              config={baseConfig}
              reference={1}
              digits={2}
              tickStep={0.2}
              homeTeam={homeTeam}
              awayTeam={awayTeam}
            />
            <TrendChart
              title="Defence strength"
              caption="Multiplier on goals conceded. Above 1.00 means a stingier defence."
              data={buildSeries(homeHistory, awayHistory, (point) => point.defence)}
              config={baseConfig}
              reference={1}
              digits={2}
              tickStep={0.2}
              homeTeam={homeTeam}
              awayTeam={awayTeam}
            />
          </div>
        </div>
      ) : (
        <p className="mt-5 rounded-3xl border border-ink/10 bg-card p-5 text-sm leading-relaxed text-muted-foreground paper-shadow sm:p-6">
          No completed league matches for these teams yet, so there are no indicator trends to
          plot. The snapshot above will start moving after their next recorded result.
        </p>
      )}
    </section>
  )
}
