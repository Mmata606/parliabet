'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw, Search, X } from 'lucide-react'
import {
  formatLongDate,
  formatShortDate,
  formatUpdatedAt,
} from '@/lib/format'
import type { BoardFixture, Matchweek } from '@/lib/types'
import { cn } from '@/lib/utils'
import { FixtureRow } from './fixture-row'

type BoardProps = {
  fixtures: BoardFixture[]
  dates: Matchweek['dates']
  leagues: Matchweek['leagues']
  defaultDateKey: string
  generatedAt: string
  dataMode: 'live' | 'snapshot'
  dataNote: string
}

type FixtureGroup = {
  key: string
  eyebrow: string
  title: string
  meta: string
  fixtures: BoardFixture[]
  showLeague: boolean
}

function matchesQuery(fixture: BoardFixture, query: string) {
  const haystack = [
    fixture.home.name,
    fixture.home.shortName,
    fixture.away.name,
    fixture.away.shortName,
    fixture.leagueShortName,
    fixture.leagueCode,
    fixture.venue,
  ]
    .join(' ')
    .toLowerCase()
  return haystack.includes(query)
}

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card'

export function MatchdayBoard({
  fixtures,
  dates,
  leagues,
  defaultDateKey,
  generatedAt,
  dataMode,
  dataNote,
}: BoardProps) {
  const router = useRouter()
  const [selectedDateKey, setSelectedDateKey] = useState(defaultDateKey)
  const [selectedLeague, setSelectedLeague] = useState('all')
  const [query, setQuery] = useState('')
  const [isRefreshing, startRefresh] = useTransition()

  const activeDateKey = dates.some((date) => date.key === selectedDateKey)
    ? selectedDateKey
    : defaultDateKey
  const activeDate = dates.find((date) => date.key === activeDateKey)
  const normalizedQuery = query.trim().toLowerCase()
  const isSearching = normalizedQuery.length > 0

  const { scopeFixtures, groups, leagueOptions, effectiveLeague } = useMemo(() => {
    const queryMatches = fixtures.filter((fixture) => {
      if (!isSearching) return true
      return matchesQuery(fixture, normalizedQuery)
    })

    const baseScope = isSearching
      ? queryMatches
      : fixtures.filter((fixture) => fixture.dateKey === activeDateKey)

    const leagueCounts = new Map<string, number>()
    for (const fixture of baseScope) {
      leagueCounts.set(
        fixture.leagueSlug,
        (leagueCounts.get(fixture.leagueSlug) ?? 0) + 1,
      )
    }

    const availableLeagues = leagues
      .filter((league) => (leagueCounts.get(league.slug) ?? 0) > 0)
      .map((league) => ({
        ...league,
        count: leagueCounts.get(league.slug) ?? 0,
      }))

    const leagueIsAvailable =
      selectedLeague !== 'all' && leagueCounts.has(selectedLeague)
    const leagueFilter = leagueIsAvailable ? selectedLeague : 'all'

    const visible = baseScope.filter(
      (fixture) => leagueFilter === 'all' || fixture.leagueSlug === leagueFilter,
    )

    const groupMap = new Map<string, FixtureGroup>()

    if (isSearching) {
      for (const fixture of visible) {
        const existing = groupMap.get(fixture.dateKey)
        if (existing) {
          existing.fixtures.push(fixture)
          existing.meta = `${existing.fixtures.length} fixtures · across the card`
        } else {
          groupMap.set(fixture.dateKey, {
            key: fixture.dateKey,
            eyebrow: formatShortDate(fixture.dateKey).toUpperCase(),
            title: formatLongDate(fixture.dateKey),
            meta: '1 fixture · across the card',
            fixtures: [fixture],
            showLeague: true,
          })
        }
      }
    } else {
      for (const fixture of visible) {
        const existing = groupMap.get(fixture.leagueSlug)
        if (existing) {
          existing.fixtures.push(fixture)
        } else {
          const league = leagues.find((item) => item.slug === fixture.leagueSlug)
          groupMap.set(fixture.leagueSlug, {
            key: fixture.leagueSlug,
            eyebrow: league?.countryCode || fixture.leagueCode,
            title: league?.shortName || fixture.leagueShortName,
            meta: '',
            fixtures: [fixture],
            showLeague: false,
          })
        }
      }
      for (const group of groupMap.values()) {
        const averageXg =
          group.fixtures.reduce((sum, fixture) => sum + fixture.totalXg, 0) /
          group.fixtures.length
        group.meta = `${group.fixtures.length} ${
          group.fixtures.length === 1 ? 'fixture' : 'fixtures'
        } · avg xG ${averageXg.toFixed(2)}`
      }
    }

    const leagueOrder = new Map(leagues.map((league, index) => [league.slug, index]))
    const orderedGroups = isSearching
      ? [...groupMap.values()]
      : [...groupMap.values()].sort(
          (a, b) =>
            (leagueOrder.get(a.key) ?? 99) - (leagueOrder.get(b.key) ?? 99),
        )

    return {
      scopeFixtures: baseScope,
      groups: orderedGroups,
      leagueOptions: availableLeagues,
      effectiveLeague: leagueFilter,
    }
  }, [activeDateKey, fixtures, isSearching, leagues, normalizedQuery, selectedLeague])

  const handleDateChange = (key: string) => {
    setSelectedDateKey(key)
    setSelectedLeague('all')
    setQuery('')
  }

  const resetView = () => {
    if (isSearching) {
      setQuery('')
      return
    }
    setSelectedLeague('all')
    setSelectedDateKey(defaultDateKey)
  }

  const handleRefresh = () => {
    startRefresh(() => {
      router.refresh()
    })
  }

  return (
    <section
      id="fixtures"
      aria-labelledby="fixtures-title"
      className="scroll-mt-40 overflow-hidden rounded-3xl border border-ink/10 bg-card paper-shadow lg:scroll-mt-28"
    >
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              The card
            </p>
            <h2
              id="fixtures-title"
              className="mt-2 text-balance font-display text-4xl font-extrabold leading-[0.95] tracking-[-0.055em] sm:text-5xl"
            >
              Read the whole matchday.
            </h2>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className={cn(
              'inline-flex h-11 items-center gap-2 rounded-full border border-ink/15 bg-card px-4 text-sm font-semibold text-ink transition-colors hover:bg-secondary disabled:cursor-wait disabled:opacity-70',
              focusRing,
            )}
          >
            <RefreshCw
              aria-hidden="true"
              className={cn('size-4', isRefreshing && 'animate-spin')}
            />
            {isRefreshing ? 'Refreshing' : 'Refresh'}
          </button>
        </div>

        <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
          Pick a day, filter a league, or search a team. Every row carries the
          model&apos;s straight-result banker and its Plus 1 second angle.
        </p>

        <div
          role="group"
          aria-label="Choose match date"
          className="no-scrollbar -mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-1"
        >
          {dates.map((date) => {
            const active = date.key === activeDateKey
            const [weekday, day] = date.label.split(' ')
            return (
              <button
                key={date.key}
                type="button"
                aria-pressed={active}
                aria-label={`${date.isToday ? 'Today' : weekday} ${day}: ${date.count} ${date.count === 1 ? 'fixture' : 'fixtures'}`}
                onClick={() => handleDateChange(date.key)}
                className={cn(
                  'flex min-w-[82px] shrink-0 flex-col items-start rounded-2xl border px-3.5 py-2.5 text-left transition-colors',
                  active
                    ? 'border-ink bg-ink text-paper'
                    : 'border-ink/10 bg-card text-ink hover:border-ink/30 hover:bg-secondary/60',
                  focusRing,
                )}
              >
                <span
                  className={cn(
                    'font-mono text-[9px] font-medium uppercase tracking-[0.14em]',
                    active ? 'text-lime' : 'text-muted-foreground',
                  )}
                >
                  {date.isToday ? 'Today' : weekday}
                </span>
                <span className="mt-1.5 font-display text-xl font-extrabold leading-none tracking-[-0.04em]">
                  {day}
                </span>
                <span
                  className={cn(
                    'mt-1.5 font-mono text-[9px] uppercase tracking-[0.08em]',
                    active ? 'text-paper/55' : 'text-muted-foreground',
                  )}
                >
                  {date.count} {date.count === 1 ? 'game' : 'games'}
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div
            role="group"
            aria-label="Filter by competition"
            className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 xl:flex-wrap xl:overflow-visible xl:pb-0"
          >
            <button
              type="button"
              aria-pressed={effectiveLeague === 'all'}
              onClick={() => setSelectedLeague('all')}
              className={cn(
                'inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-colors',
                effectiveLeague === 'all'
                  ? 'border-ink bg-ink text-lime'
                  : 'border-ink/10 bg-card text-ink/75 hover:border-ink/25 hover:bg-secondary',
                focusRing,
              )}
            >
              All competitions
              <span
                className={cn(
                  'font-mono text-[10px] font-normal',
                  effectiveLeague === 'all' ? 'text-lime/70' : 'text-muted-foreground',
                )}
              >
                {scopeFixtures.length}
              </span>
            </button>
            {leagueOptions.map((league) => {
              const active = effectiveLeague === league.slug
              return (
                <button
                  key={league.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedLeague(league.slug)}
                  className={cn(
                    'inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-colors',
                    active
                      ? 'border-ink bg-ink text-lime'
                      : 'border-ink/10 bg-card text-ink/75 hover:border-ink/25 hover:bg-secondary',
                    focusRing,
                  )}
                >
                  {league.shortName}
                  <span
                    className={cn(
                      'font-mono text-[10px] font-normal',
                      active ? 'text-lime/70' : 'text-muted-foreground',
                    )}
                  >
                    {league.count}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="relative w-full shrink-0 xl:w-[236px]">
            <label htmlFor="fixture-search" className="sr-only">
              Search teams, competitions or venues
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id="fixture-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search teams or leagues"
              autoComplete="off"
              className="h-10 w-full rounded-full border border-ink/10 bg-card pl-10 pr-10 text-sm text-ink placeholder:text-muted-foreground/70 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ring/35 [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-ink/10 pt-4 text-xs text-muted-foreground">
          <span>
            {isSearching ? (
              <>
                Searching all dates for{' '}
                <span className="font-semibold text-ink">
                  &ldquo;{query.trim()}&rdquo;
                </span>
              </>
            ) : (
              <>
                {activeDate?.isToday ? 'Today' : 'Next up'} ·{' '}
                <span className="font-semibold text-ink">
                  {formatLongDate(activeDateKey)}
                </span>
              </>
            )}
          </span>
          <span>
            Updated {formatUpdatedAt(generatedAt)} SAST · Model probabilities,
            not bookmaker odds
          </span>
        </div>
      </div>

      {dataMode === 'snapshot' ? (
        <div
          role="status"
          className="border-y border-destructive/25 bg-destructive/10 px-5 py-3 text-xs leading-relaxed text-ink sm:px-6"
        >
          {dataNote}
        </div>
      ) : null}

      {groups.length > 0 ? (
        <div>
          {groups.map((group) => (
            <div key={group.key}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-y border-ink/10 bg-secondary/70 px-4 py-3 sm:px-6">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex h-7 min-w-10 shrink-0 items-center justify-center rounded-lg bg-ink px-2 font-mono text-[9px] font-medium uppercase tracking-[0.08em] text-lime">
                    {group.eyebrow}
                  </span>
                  <h3 className="truncate font-display text-[19px] font-extrabold leading-none tracking-[-0.035em]">
                    {group.title}
                  </h3>
                </div>
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                  {group.meta}
                </p>
              </div>
              <div>
                {group.fixtures.map((fixture) => (
                  <FixtureRow
                    key={fixture.id}
                    fixture={fixture}
                    showLeague={group.showLeague}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="border-t border-ink/10 px-5 py-16 text-center sm:px-6">
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-secondary text-ink">
            <Search aria-hidden="true" className="size-5" />
          </div>
          <h3 className="mt-4 text-balance font-display text-2xl font-extrabold tracking-[-0.04em]">
            No fixtures in this slice.
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">
            {isSearching
              ? `Nothing matched “${query.trim()}”. Try a club name, a competition, or clear the search to see the whole card.`
              : 'Try another date or competition filter to bring the card back.'}
          </p>
          <button
            type="button"
            onClick={resetView}
            className={cn(
              'mt-5 inline-flex h-10 items-center justify-center rounded-full bg-ink px-5 text-sm font-bold text-lime transition-transform hover:-translate-y-0.5',
              focusRing,
            )}
          >
            Reset view
          </button>
        </div>
      )}
    </section>
  )
}
