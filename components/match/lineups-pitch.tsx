'use client'

import { useMemo, useState } from 'react'
import { clamp } from '@/lib/format'
import { initialsOf, ratingTone, type RatingTone } from '@/lib/ratings'
import type { LineupPlayer, TeamLineup } from '@/lib/types'
import { cn } from '@/lib/utils'
import { RatingBadge } from '../rating-badge'
import { TeamLogo } from '../team-logo'

type Side = 'home' | 'away'
type MetricKey = 'rating' | 'goals' | 'assists' | 'apps'

type Slot = {
  key: Side
  name: string
  shortName: string
  logo: string
  lineup: TeamLineup | null
}

const METRICS: { key: MetricKey; label: string }[] = [
  { key: 'rating', label: 'Rating' },
  { key: 'goals', label: 'Goals' },
  { key: 'assists', label: 'Assists' },
  { key: 'apps', label: 'Apps' },
]

const TONE_BAR: Record<RatingTone, string> = {
  high: 'bg-lime ring-1 ring-inset ring-ink/15',
  mid: 'bg-amber',
  low: 'bg-coral',
}

function xiOf(lineup: TeamLineup): LineupPlayer[] {
  const outfield = lineup.rows.flat()
  return lineup.goalkeeper ? [lineup.goalkeeper, ...outfield] : outfield
}

function metricValue(player: LineupPlayer, metric: MetricKey): number {
  if (metric === 'rating') return player.rating ?? 0
  if (metric === 'apps') return player.appearances
  return player[metric]
}

function metricDisplay(player: LineupPlayer, metric: MetricKey): string {
  if (metric === 'rating') return player.rating != null ? player.rating.toFixed(2) : '–'
  return String(metricValue(player, metric))
}

function metricBarWidth(player: LineupPlayer, metric: MetricKey, max: number): number {
  if (metric === 'rating') {
    if (player.rating == null) return 0
    return clamp(((player.rating - 5) / 4) * 100, 8, 100)
  }
  const value = metricValue(player, metric)
  if (value <= 0) return 0
  return clamp((value / Math.max(1, max)) * 100, 8, 100)
}

function topRated(players: LineupPlayer[]): LineupPlayer | null {
  return players.reduce<LineupPlayer | null>((best, player) => {
    if (!best) return player
    return (player.rating ?? 0) > (best.rating ?? 0) ? player : best
  }, null)
}

export function LineupsPitch({
  home,
  away,
}: {
  home: Omit<Slot, 'key'>
  away: Omit<Slot, 'key'>
}) {
  const slots: Slot[] = useMemo(
    () => [
      { key: 'home', ...home },
      { key: 'away', ...away },
    ],
    [home, away],
  )
  const available = slots.filter((slot) => slot.lineup != null)
  const [selectedSide, setSelectedSide] = useState<Side>(
    (available[0]?.key as Side) || 'home',
  )
  const [metric, setMetric] = useState<MetricKey>('rating')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const activeSlot = slots.find((slot) => slot.key === selectedSide) ?? available[0]
  const lineup = activeSlot?.lineup ?? null
  if (!activeSlot || !lineup) return null

  const xi = xiOf(lineup)
  const topPlayer = topRated(xi)
  const selected = xi.find((player) => player.id === selectedId) ?? topPlayer
  const maxMetric = Math.max(1, ...xi.map((player) => metricValue(player, metric)))
  const sortedXI = [...xi].sort(
    (a, b) =>
      metricValue(b, metric) - metricValue(a, metric) ||
      (b.rating ?? 0) - (a.rating ?? 0),
  )
  const metricLabel = METRICS.find((item) => item.key === metric)?.label ?? 'Rating'

  const renderToken = (player: LineupPlayer) => {
    const isSelected = selected?.id === player.id
    return (
      <button
        key={player.id}
        type="button"
        onClick={() => setSelectedId(player.id)}
        aria-pressed={isSelected}
        aria-label={`${player.name}, number ${player.jersey}, ${player.positionName}, ${
          player.rating != null
            ? `rating ${player.rating.toFixed(2)}`
            : 'rating unavailable'
        }`}
        className="group flex w-full max-w-[76px] flex-col items-center rounded-xl px-0.5 pb-1 pt-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime sm:max-w-[108px]"
      >
        <span className="relative mb-2">
          <span
            className={cn(
              'grid size-10 place-items-center rounded-full bg-paper font-display text-[11px] font-extrabold text-ink transition-transform group-hover:-translate-y-0.5 sm:size-12 sm:text-sm lg:size-14 lg:text-base',
              isSelected
                ? 'ring-2 ring-lime ring-offset-2 ring-offset-pitch'
                : 'ring-2 ring-ink/25',
            )}
          >
            {initialsOf(player.name)}
          </span>
          <RatingBadge
            rating={player.rating}
            size="sm"
            className="absolute -bottom-2 left-1/2 -translate-x-1/2 shadow-sm sm:h-6 sm:min-w-11 sm:px-1.5 sm:text-xs"
          />
        </span>
        <span className="mt-1.5 w-full whitespace-normal break-words text-center text-[10px] font-semibold leading-[1.15] text-paper/90 sm:text-[11px]">
          <span className="font-mono text-[9px] text-paper/70 sm:text-[10px]">
            {player.jersey}
          </span>{' '}
          {player.shortName}
        </span>
      </button>
    )
  }

  return (
    <section
      id="lineups"
      aria-labelledby="lineups-title"
      className="scroll-mt-32 rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 lg:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Lineups
          </p>
          <h2
            id="lineups-title"
            className="mt-2 text-balance font-display text-3xl font-extrabold leading-[0.96] tracking-[-0.05em] sm:text-[38px]"
          >
            The shape of the XI.
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-ink/15 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          {lineup.formation} · {lineup.sourceLabel}
        </span>
      </div>

      <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
        Each shirt carries a Parliabet form rating on a 10-point scale, colour
        coded from the season output behind it. Pick a player to read his
        numbers, or switch the ranking below the pitch.
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Choose a lineup" className="flex flex-wrap gap-1.5">
          {available.map((slot) => {
            const active = slot.key === activeSlot.key
            return (
              <button
                key={slot.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedSide(slot.key)
                  setSelectedId(null)
                }}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'border-ink bg-ink text-paper'
                    : 'border-ink/15 bg-card text-ink hover:bg-secondary',
                )}
              >
                <TeamLogo src={slot.logo} name={slot.name} size="sm" />
                {slot.shortName}
                <span
                  className={cn(
                    'font-mono text-[10px] font-normal',
                    active ? 'text-lime' : 'text-muted-foreground',
                  )}
                >
                  {slot.lineup?.formation}
                </span>
              </button>
            )
          })}
        </div>

        <div
          role="group"
          aria-label="Rank the XI by"
          className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto"
        >
          {METRICS.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={metric === item.key}
              onClick={() => setMetric(item.key)}
              className={cn(
                'whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                metric === item.key
                  ? 'bg-ink text-lime'
                  : 'bg-secondary text-ink/75 hover:bg-secondary/70 hover:text-ink',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="pitch-turf mt-4 overflow-hidden rounded-2xl p-2.5 text-paper sm:p-4">
        <div className="relative rounded-[14px] border border-paper/20">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute inset-x-0 top-1/2 h-px bg-paper/20" />
            <div className="absolute left-1/2 top-1/2 size-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-paper/20 sm:size-28" />
            <div className="absolute left-1/2 top-0 h-[15%] w-[46%] -translate-x-1/2 border-x border-b border-paper/20" />
            <div className="absolute bottom-0 left-1/2 h-[15%] w-[46%] -translate-x-1/2 border-x border-t border-paper/20" />
            <div className="absolute left-1/2 top-0 h-[6%] w-[20%] -translate-x-1/2 border-x border-b border-paper/20" />
            <div className="absolute bottom-0 left-1/2 h-[6%] w-[20%] -translate-x-1/2 border-x border-t border-paper/20" />
            <div className="absolute left-1/2 top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-paper/40" />
          </div>

          <div
            role="group"
            aria-label={`${activeSlot.shortName} starting XI on the pitch`}
            className="relative flex min-h-[430px] flex-col justify-between gap-4 px-1.5 py-6 sm:min-h-[510px] sm:gap-6 sm:px-6 sm:py-8"
          >
            {lineup.goalkeeper ? (
              <div className="flex justify-center">{renderToken(lineup.goalkeeper)}</div>
            ) : null}
            {lineup.rows.map((row, index) => (
              <div
                key={index}
                className="flex items-start justify-evenly gap-0.5 sm:gap-2"
              >
                {row.map((player) => renderToken(player))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {selected ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-2xl bg-secondary/65 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-paper font-display text-sm font-extrabold text-ink ring-2 ring-ink/10">
              {initialsOf(selected.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-base font-extrabold leading-tight tracking-[-0.02em] text-ink">
                {selected.name}
              </p>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                #{selected.jersey || '–'} · {selected.positionName}
                {selected.nationality ? ` · ${selected.nationality}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <RatingBadge rating={selected.rating} size="lg" />
            <dl className="grid grid-cols-4 gap-3 text-center sm:gap-5">
              {[
                { label: 'Apps', value: selected.appearances },
                { label: 'Goals', value: selected.goals },
                { label: 'Assists', value: selected.assists },
                { label: 'Shots', value: selected.shots },
              ].map((stat) => (
                <div key={stat.label}>
                  <dd className="font-mono text-base font-medium leading-none tracking-[-0.04em] text-ink">
                    {stat.value}
                  </dd>
                  <dt className="mt-1 font-mono text-[8px] uppercase tracking-[0.1em] text-muted-foreground">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          </div>
        </div>
      ) : null}

      <h3 className="mt-6 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        {activeSlot.shortName} XI ranked by {metricLabel.toLowerCase()}
      </h3>
      <ol className="mt-1 grid gap-x-6 sm:grid-cols-2">
        {sortedXI.map((player) => {
          const isSelected = selected?.id === player.id
          const barWidth = metricBarWidth(player, metric, maxMetric)
          const tone = player.rating != null ? ratingTone(player.rating) : null
          return (
            <li key={player.id} className="border-b border-ink/10 last:border-b-0">
              <button
                type="button"
                onClick={() => setSelectedId(player.id)}
                aria-pressed={isSelected}
                className="flex w-full items-center gap-2.5 rounded-md py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="w-5 shrink-0 text-right font-mono text-[10px] text-muted-foreground">
                  {player.jersey}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span
                      className={cn(
                        'truncate text-[13px] leading-tight',
                        isSelected
                          ? 'font-bold text-ink'
                          : 'font-semibold text-ink/85',
                      )}
                    >
                      {player.name}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      {metricDisplay(player, metric)}
                    </span>
                  </span>
                  <span className="mt-1 block h-1 overflow-hidden rounded-full bg-secondary">
                    <span
                      className={cn(
                        'block h-full rounded-full',
                        metric === 'rating' && tone
                          ? TONE_BAR[tone]
                          : 'bg-ink/60',
                      )}
                      style={{ width: `${barWidth}%` }}
                    />
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-sm bg-lime ring-1 ring-inset ring-ink/15"
          />
          7.0+ strong
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 rounded-sm bg-amber" />
          6.5–6.9 steady
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 rounded-sm bg-coral" />
          under 6.5 quiet
        </span>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
        {lineup.sourceNote} The PBL form rating (out of 10) is the Parliabet
        model&apos;s own number, built from season appearances, goals, assists,
        shots and saves in the ESPN squad feed. It is not a SofaScore rating,
        and no live match-rating feed is connected.
      </p>
    </section>
  )
}
