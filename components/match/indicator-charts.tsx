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

const shortDate = new Intl.DateTimeFormat('en-ZA', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})
const longDate = new Intl.DateTimeFormat('en-ZA', {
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
  domainFloor,
  domainCeil,
  homeTeam,
  awayTeam,
}: {
  title: string
  caption: string
  data: SeriesPoint[]
  config: ChartConfig
  reference: number
  digits: number
  domainFloor: number
  domainCeil: number
  homeTeam: string
  awayTeam: string
}) {
  return (
    <figure className="panel rounded-lg px-4 pt-4 pb-3">
      <figcaption className="mb-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{caption}</p>
      </figcaption>

      <ChartContainer config={config} className="aspect-auto h-48 w-full sm:h-56">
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
            tickCount={4}
            domain={[(min: number) => Math.min(min, domainFloor), (max: number) => Math.max(max, domainCeil)]}
            tickFormatter={(value: number) => value.toFixed(digits)}
          />
          <ReferenceLine y={reference} stroke="var(--border)" strokeDasharray="4 4" />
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
          <span aria-hidden="true" className="h-0.5 w-4 rounded bg-home" />
          <span className="text-foreground">{homeTeam}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-0.5 w-4 rounded bg-away" />
          <span className="text-foreground">{awayTeam}</span>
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
  if (homeHistory.length === 0 && awayHistory.length === 0) {
    return (
      <p className="panel rounded-lg px-5 py-6 text-sm text-muted-foreground">
        No completed matches yet for these teams, so there are no indicator trends to plot.
      </p>
    )
  }

  const baseConfig: ChartConfig = {
    home: { label: homeTeam, color: 'var(--home)' },
    away: { label: awayTeam, color: 'var(--away)' },
  }

  const eloSeries = buildSeries(homeHistory, awayHistory, (point) => point.elo)
  const attackSeries = buildSeries(homeHistory, awayHistory, (point) => point.attack)
  const defenceSeries = buildSeries(homeHistory, awayHistory, (point) => point.defence)

  return (
    <div className="flex flex-col gap-4">
      <TrendChart
        title="Elo rating"
        caption="Rating after each recorded match; the dashed line is the 1500 starting rating."
        data={eloSeries}
        config={baseConfig}
        reference={1500}
        digits={0}
        domainFloor={1480}
        domainCeil={1520}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <TrendChart
          title="Attack strength"
          caption="Multiplier on expected goals scored. Start value 1.00; the dashed line is par."
          data={attackSeries}
          config={baseConfig}
          reference={1}
          digits={2}
          domainFloor={0.95}
          domainCeil={1.05}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
        />
        <TrendChart
          title="Defence strength"
          caption="Multiplier on expected goals conceded. Above 1.00 means a stingier defence."
          data={defenceSeries}
          config={baseConfig}
          reference={1}
          digits={2}
          domainFloor={0.95}
          domainCeil={1.05}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
        />
      </div>
    </div>
  )
}
