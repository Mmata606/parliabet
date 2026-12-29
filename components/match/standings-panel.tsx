'use client'

import { Fragment, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { formatUpdatedAt } from '@/lib/format'
import type {
  LeagueStandings,
  StandingRow,
  StandingSplit,
  StandingZoneTone,
} from '@/lib/types'
import { cn } from '@/lib/utils'
import { RatingBadge } from '../rating-badge'
import { TeamLogo } from '../team-logo'

type Venue = 'all' | 'home' | 'away'

const VENUES: { key: Venue; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'home', label: 'Home' },
  { key: 'away', label: 'Away' },
]

const VENUE_LABEL: Record<Venue, string> = {
  all: 'overall',
  home: 'home',
  away: 'away',
}

const ZONE_RAIL: Record<StandingZoneTone, string> = {
  cl: 'border-l-ink',
  el: 'border-l-moss',
  conf: 'border-l-lime',
  promo: 'border-l-lime',
  playoff: 'border-l-moss',
  rel: 'border-l-coral',
}

const ZONE_DOT: Record<StandingZoneTone, string> = {
  cl: 'bg-ink',
  el: 'bg-moss',
  conf: 'bg-lime ring-1 ring-inset ring-ink/25',
  promo: 'bg-lime ring-1 ring-inset ring-ink/25',
  playoff: 'bg-moss',
  rel: 'bg-coral',
}

function splitFor(row: StandingRow, venue: Venue): StandingSplit | null {
  return venue === 'all' ? row.all : row[venue]
}

function formatDiff(gd: number): string {
  return gd > 0 ? `+${gd}` : String(gd)
}

export function StandingsPanel({
  standings,
  highlightTeamIds = [],
  highlightLabel = 'Current team',
  compact = false,
  id = 'standings',
  eyebrow = 'Standings',
  title,
  description,
  fullTableHref,
}: {
  standings: LeagueStandings
  highlightTeamIds?: string[]
  highlightLabel?: string
  compact?: boolean
  id?: string
  eyebrow?: string
  title?: string
  description?: string
  fullTableHref?: string
}) {
  const [venue, setVenue] = useState<Venue>('all')
  const headingId = `${id}-title`
  const highlightSet = useMemo(() => new Set(highlightTeamIds), [highlightTeamIds])

  const rows = useMemo(() => {
    return standings.rows
      .map((row) => ({ row, split: splitFor(row, venue) }))
      .filter(
        (entry): entry is { row: StandingRow; split: StandingSplit } =>
          entry.split !== null,
      )
      .sort(
        (a, b) =>
          b.split.points - a.split.points ||
          b.split.gd - a.split.gd ||
          b.split.gf - a.split.gf ||
          a.row.name.localeCompare(b.row.name),
      )
  }, [standings, venue])

  const zoneAt = (position: number) =>
    standings.zones.find(
      (zone) => position >= zone.from && position <= zone.to,
    ) ?? null

  const heading = title ?? `${standings.leagueName} ${standings.seasonLabel}`

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="scroll-mt-32 rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 lg:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {eyebrow}
          </p>
          <h2
            id={headingId}
            className="mt-2 text-balance font-display text-3xl font-extrabold leading-[0.96] tracking-[-0.05em] sm:text-[38px]"
          >
            {heading}
          </h2>
        </div>
        {fullTableHref ? (
          <Link
            href={fullTableHref}
            prefetch={false}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-ink/15 px-3 py-1.5 text-xs font-bold text-ink transition-colors hover:bg-ink hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Full table
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        ) : (
          <span className="shrink-0 rounded-full border border-ink/15 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
            {standings.seasonLabel} · {standings.leagueCountry}
          </span>
        )}
      </div>

      <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
        {description ??
          'Average squad rating, points and goal difference for every club. Switch between the full table and the home or away splits; colour rails mark the competition places.'}
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Table split"
          className="inline-flex rounded-full bg-secondary p-1"
        >
          {VENUES.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={venue === item.key}
              onClick={() => setVenue(item.key)}
              className={cn(
                'rounded-full px-4 py-1.5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                venue === item.key
                  ? 'bg-ink text-lime'
                  : 'text-ink/70 hover:text-ink',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          {VENUE_LABEL[venue]} table · updated {formatUpdatedAt(standings.updatedAt)} SAST
        </p>
      </div>

      {rows.length > 0 ? (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full table-fixed border-collapse">
            <caption className="sr-only">
              {standings.leagueName} {standings.seasonLabel} {VENUE_LABEL[venue]} table
              with average player rating, played, goal difference and points
            </caption>
            <thead>
              <tr className="border-b border-ink/15">
                <th
                  scope="col"
                  className="w-8 border-l-[3px] border-l-transparent pb-2 pl-1 text-left font-mono text-[9px] font-normal uppercase tracking-[0.12em] text-muted-foreground"
                >
                  #
                </th>
                <th
                  scope="col"
                  className="pb-2 text-left font-mono text-[9px] font-normal uppercase tracking-[0.12em] text-muted-foreground"
                >
                  Team
                </th>
                <th
                  scope="col"
                  title="Average player rating"
                  className="w-12 pb-2 text-center font-mono text-[9px] font-normal uppercase tracking-[0.12em] text-muted-foreground"
                >
                  ASR
                </th>
                <th
                  scope="col"
                  title="Played"
                  className="w-8 pb-2 text-center font-mono text-[9px] font-normal uppercase tracking-[0.12em] text-muted-foreground"
                >
                  P
                </th>
                <th
                  scope="col"
                  title="Goal difference"
                  className="w-11 pb-2 text-right font-mono text-[9px] font-normal uppercase tracking-[0.12em] text-muted-foreground"
                >
                  Diff
                </th>
                <th
                  scope="col"
                  title="Points"
                  className="w-10 pb-2 pr-1 text-right font-mono text-[9px] font-normal uppercase tracking-[0.12em] text-muted-foreground"
                >
                  PTS
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ row, split }, index) => {
                const position = index + 1
                const zone = zoneAt(position)
                const showZoneHeader = zone !== null && zone.from === position
                const railClass = zone ? ZONE_RAIL[zone.tone] : 'border-l-transparent'
                const highlighted = highlightSet.has(row.teamId)

                return (
                  <Fragment key={row.teamId}>
                    {showZoneHeader && zone ? (
                      <tr>
                        <th
                          colSpan={6}
                          scope="colgroup"
                          className={cn('border-l-[3px] pb-1 pt-4 text-left', ZONE_RAIL[zone.tone])}
                        >
                          <span className="inline-flex items-center gap-2 pl-2 font-mono text-[10px] font-normal uppercase tracking-[0.12em] text-muted-foreground">
                            <span
                              aria-hidden="true"
                              className={cn('size-1.5 rounded-full', ZONE_DOT[zone.tone])}
                            />
                            {zone.label}
                          </span>
                        </th>
                      </tr>
                    ) : null}
                    <tr className={cn(highlighted && 'bg-lime/50')}>
                      <td
                        className={cn(
                          'border-l-[3px] py-2 pl-1 align-middle font-mono text-[11px]',
                          railClass,
                          highlighted ? 'font-medium text-ink' : 'text-muted-foreground',
                        )}
                      >
                        {position}
                      </td>
                      <td className="py-2 pr-1 align-middle">
                        <span className="flex min-w-0 items-center gap-2">
                          <TeamLogo src={row.logo} name={row.name} size="sm" />
                          <span
                            className={cn(
                              'min-w-0 truncate text-ink',
                              compact ? 'text-[13px]' : 'text-sm',
                              highlighted ? 'font-extrabold' : 'font-semibold',
                            )}
                          >
                            {compact ? row.shortName : row.name}
                          </span>
                          {highlighted ? (
                            <>
                              <span className="hidden shrink-0 rounded-full bg-ink px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.08em] text-lime lg:inline">
                                {highlightLabel}
                              </span>
                              <span className="sr-only">({highlightLabel})</span>
                            </>
                          ) : null}
                        </span>
                      </td>
                      <td className="py-2 text-center align-middle">
                        <RatingBadge rating={row.avgRating} size="sm" />
                        <span className="sr-only"> average rating</span>
                      </td>
                      <td className="py-2 text-center align-middle font-mono text-xs text-ink/75">
                        {split.played}
                      </td>
                      <td className="whitespace-nowrap py-2 text-right align-middle font-mono text-xs text-ink/75">
                        {formatDiff(split.gd)}
                      </td>
                      <td className="py-2 pr-1 text-right align-middle font-mono text-sm font-medium leading-none tracking-[-0.03em] text-ink">
                        {split.points}
                      </td>
                    </tr>
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-4 rounded-2xl bg-secondary/65 p-4 text-xs leading-relaxed text-muted-foreground">
          No {VENUE_LABEL[venue]} split came back for this league right now. Switch back
          to All for the full table.
        </p>
      )}

      <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
        ASR is the Parliabet average squad rating: an appearance-weighted mean of
        our 10-point form ratings from the ESPN squad feed. Home and away splits
        are built from every completed league fixture this season. Zones follow
        the competition&apos;s places; highlighted rows are the teams in focus.
      </p>
    </section>
  )
}
