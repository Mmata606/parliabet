'use client'

import { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  ListChecks,
  Search,
  SlidersHorizontal,
  Ticket,
  X,
  type LucideIcon,
} from 'lucide-react'
import { formatUpdatedAt } from '@/lib/format'
import type { LedgerBet, LedgerData } from '@/lib/types'
import { cn } from '@/lib/utils'
import { BetRow } from './bet-row'

const PAGE_SIZE = 8

type Tab = 'open' | 'settled'
type RoleFilter = 'all' | 'banker' | 'plus1'
type OutcomeFilter = 'all' | 'won' | 'lost'

const ROLE_OPTIONS: { value: RoleFilter; label: string }[] = [
  { value: 'all', label: 'All picks' },
  { value: 'banker', label: 'Banker' },
  { value: 'plus1', label: 'Plus 1' },
]

const OUTCOME_OPTIONS: { value: OutcomeFilter; label: string }[] = [
  { value: 'all', label: 'All results' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' },
]

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card'

function matchesQuery(bet: LedgerBet, query: string) {
  return [
    bet.homeName,
    bet.homeShort,
    bet.awayName,
    bet.awayShort,
    bet.leagueShortName,
    bet.leagueCode,
    bet.selection,
    bet.selectionShort,
    bet.market,
  ]
    .join(' ')
    .toLowerCase()
    .includes(query)
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 items-center rounded-full border px-3.5 text-xs font-semibold transition-colors',
        active
          ? 'border-ink bg-ink text-lime'
          : 'border-ink/12 bg-card text-ink/75 hover:border-ink/25 hover:bg-secondary',
        focusRing,
      )}
    >
      {children}
    </button>
  )
}

export function MyBetsLedger({ data }: { data: LedgerData }) {
  const [tab, setTab] = useState<Tab>(data.open.length ? 'open' : 'settled')
  const [league, setLeague] = useState('all')
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [role, setRole] = useState<RoleFilter>('all')
  const [outcome, setOutcome] = useState<OutcomeFilter>('all')
  const [page, setPage] = useState(1)

  const searchInputRef = useRef<HTMLInputElement>(null)
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({
    open: null,
    settled: null,
  })
  const topRef = useRef<HTMLElement>(null)

  const source = tab === 'open' ? data.open : data.settled
  const normalizedQuery = query.trim().toLowerCase()

  const leagueOptions = useMemo(() => {
    const counts = new Map<string, { slug: string; name: string; count: number }>()
    for (const bet of source) {
      const existing = counts.get(bet.leagueSlug)
      if (existing) existing.count += 1
      else {
        counts.set(bet.leagueSlug, {
          slug: bet.leagueSlug,
          name: bet.leagueShortName,
          count: 1,
        })
      }
    }
    return [...counts.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [source])

  const effectiveLeague =
    league !== 'all' && leagueOptions.some((option) => option.slug === league)
      ? league
      : 'all'
  const effectiveOutcome = tab === 'settled' ? outcome : 'all'

  const filtered = useMemo(
    () =>
      source.filter((bet) => {
        if (effectiveLeague !== 'all' && bet.leagueSlug !== effectiveLeague) {
          return false
        }
        if (role !== 'all' && bet.role !== role) return false
        if (
          effectiveOutcome !== 'all' &&
          bet.won !== (effectiveOutcome === 'won')
        ) {
          return false
        }
        if (normalizedQuery && !matchesQuery(bet, normalizedQuery)) return false
        return true
      }),
    [source, effectiveLeague, role, effectiveOutcome, normalizedQuery],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )
  const rangeStart = filtered.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, filtered.length)
  const activeFilterCount =
    (role !== 'all' ? 1 : 0) + (effectiveOutcome !== 'all' ? 1 : 0)

  const TABS: { id: Tab; label: string; icon: LucideIcon; count: number }[] = [
    { id: 'open', label: 'Open bets', icon: Ticket, count: data.open.length },
    { id: 'settled', label: 'Settled bets', icon: ListChecks, count: data.settled.length },
  ]

  const switchTab = (next: Tab) => {
    if (next === tab) return
    setTab(next)
    setLeague('all')
    setQuery('')
    setSearchOpen(false)
    setRole('all')
    setOutcome('all')
    setPage(1)
  }

  const handleTabKeys = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const next: Tab = tab === 'open' ? 'settled' : 'open'
    switchTab(next)
    tabRefs.current[next]?.focus()
  }

  const toggleSearch = () => {
    if (searchOpen) {
      setSearchOpen(false)
      setQuery('')
      setPage(1)
      return
    }
    setSearchOpen(true)
    requestAnimationFrame(() => searchInputRef.current?.focus())
  }

  const resetView = () => {
    setLeague('all')
    setRole('all')
    setOutcome('all')
    setQuery('')
    setSearchOpen(false)
    setPage(1)
  }

  const goToPage = (next: number) => {
    const clamped = Math.min(totalPages, Math.max(1, next))
    if (clamped === currentPage) return
    setPage(clamped)
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const isEmpty = filtered.length === 0
  const hasNoBetsAtAll = source.length === 0

  const emptyMessage =
    hasNoBetsAtAll
      ? tab === 'open'
        ? 'There are no open bets on the card right now.'
        : data.historyMode === 'unavailable'
          ? 'There are no settled bets on the ledger yet — the results window did not load.'
          : 'There are no settled bets on the ledger yet. Picks settle here at full time.'
      : normalizedQuery
        ? `Nothing matched “${query.trim()}”.`
        : 'No bets match these filters.'

  return (
    <section
      ref={topRef}
      aria-labelledby="ledger-title"
      className="scroll-mt-28 rounded-3xl border border-ink/10 bg-card p-4 paper-shadow sm:p-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            The ledger
          </p>
          <h2
            id="ledger-title"
            className="mt-1.5 text-balance font-display text-[28px] font-extrabold leading-none tracking-[-0.045em] text-ink"
          >
            Open and settled picks.
          </h2>
        </div>
        <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
          Updated {formatUpdatedAt(data.generatedAt)} SAST
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Bet status"
        className="mt-5 grid grid-cols-2 gap-1 rounded-2xl bg-secondary p-1"
      >
        {TABS.map((item) => {
          const active = item.id === tab
          return (
            <button
              key={item.id}
              ref={(node) => {
                tabRefs.current[item.id] = node
              }}
              id={`ledger-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="ledger-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => switchTab(item.id)}
              onKeyDown={handleTabKeys}
              className={cn(
                'inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border text-[13px] font-bold transition-colors sm:gap-2 sm:text-sm',
                active
                  ? 'border-ink/10 bg-card text-ink shadow-[0_1px_0_rgb(18_36_27/0.06),0_10px_20px_-16px_rgb(18_36_27/0.5)]'
                  : 'border-transparent text-ink/60 hover:text-ink',
                focusRing,
              )}
            >
              <item.icon aria-hidden="true" className="hidden size-4 shrink-0 min-[380px]:block" />
              <span>{item.label}</span>
              <span
                className={cn(
                  'hidden rounded-full px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none min-[380px]:inline',
                  active ? 'bg-secondary text-ink' : 'bg-card/70 text-muted-foreground',
                )}
              >
                {item.count}
              </span>
            </button>
          )
        })}
      </div>

      <div
        id="ledger-panel"
        role="tabpanel"
        aria-labelledby={`ledger-tab-${tab}`}
        className="mt-4"
      >
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <label htmlFor="bet-league" className="sr-only">
              Filter by competition
            </label>
            <select
              id="bet-league"
              value={effectiveLeague}
              onChange={(event) => {
                setLeague(event.target.value)
                setPage(1)
              }}
              className={cn(
                'h-12 w-full appearance-none rounded-xl border border-ink/12 bg-card pl-4 pr-10 text-[15px] font-semibold text-ink focus:border-ink/35 focus:outline-none focus:ring-2 focus:ring-ring/35',
                focusRing,
              )}
            >
              <option value="all">All competitions</option>
              {leagueOptions.map((option) => (
                <option key={option.slug} value={option.slug}>
                  {option.name} ({option.count})
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
          </div>

          <button
            type="button"
            onClick={toggleSearch}
            aria-expanded={searchOpen}
            aria-controls="bet-search-panel"
            aria-label={searchOpen ? 'Hide search' : 'Search bets'}
            className={cn(
              'grid size-12 shrink-0 place-items-center rounded-xl border transition-colors',
              searchOpen
                ? 'border-ink bg-ink text-lime'
                : 'border-ink/12 bg-card text-ink hover:bg-secondary',
              focusRing,
            )}
          >
            <Search aria-hidden="true" className="size-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => setFiltersOpen((value) => !value)}
            aria-expanded={filtersOpen}
            aria-controls="bet-filters-panel"
            aria-label="Filters"
            className={cn(
              'relative grid size-12 shrink-0 place-items-center rounded-xl border transition-colors',
              filtersOpen || activeFilterCount > 0
                ? 'border-ink bg-ink text-lime'
                : 'border-ink/12 bg-card text-ink hover:bg-secondary',
              focusRing,
            )}
          >
            <SlidersHorizontal aria-hidden="true" className="size-[18px]" />
            {activeFilterCount > 0 ? (
              <span
                aria-hidden="true"
                className="absolute right-2 top-2 size-2 rounded-full bg-destructive ring-2 ring-ink"
              />
            ) : null}
          </button>
        </div>

        {searchOpen ? (
          <div id="bet-search-panel" className="relative mt-2.5">
            <label htmlFor="bet-search" className="sr-only">
              Search bets by team, league or selection
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              ref={searchInputRef}
              id="bet-search"
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
              placeholder="Search a team, league or pick"
              autoComplete="off"
              className="h-12 w-full rounded-xl border border-ink/12 bg-card pl-10 pr-11 text-[15px] text-ink placeholder:text-muted-foreground/70 focus:border-ink/35 focus:outline-none focus:ring-2 focus:ring-ring/35 [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setPage(1)
                  searchInputRef.current?.focus()
                }}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            ) : null}
          </div>
        ) : null}

        {filtersOpen ? (
          <div
            id="bet-filters-panel"
            className="mt-2.5 flex flex-col gap-3 rounded-2xl border border-ink/10 bg-secondary/60 p-3.5"
          >
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                Pick
              </p>
              <div
                role="group"
                aria-label="Filter by pick"
                className="mt-2 flex flex-wrap gap-1.5"
              >
                {ROLE_OPTIONS.map((option) => (
                  <FilterChip
                    key={option.value}
                    active={role === option.value}
                    onClick={() => {
                      setRole(option.value)
                      setPage(1)
                    }}
                  >
                    {option.label}
                  </FilterChip>
                ))}
              </div>
            </div>
            {tab === 'settled' ? (
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                  Result
                </p>
                <div
                  role="group"
                  aria-label="Filter by result"
                  className="mt-2 flex flex-wrap gap-1.5"
                >
                  {OUTCOME_OPTIONS.map((option) => (
                    <FilterChip
                      key={option.value}
                      active={outcome === option.value}
                      onClick={() => {
                        setOutcome(option.value)
                        setPage(1)
                      }}
                    >
                      {option.label}
                    </FilterChip>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {isEmpty ? (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber/70 bg-amber/15 px-3.5 py-3 text-sm leading-relaxed text-ink"
          >
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <p className="text-pretty">
              {emptyMessage}{' '}
              {hasNoBetsAtAll ? (
                <Link
                  href="/#fixtures"
                  prefetch={false}
                  className="rounded-sm font-bold underline underline-offset-2 hover:text-ink/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Read the card
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={resetView}
                  className="rounded-sm font-bold underline underline-offset-2 hover:text-ink/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Reset filters
                </button>
              )}
            </p>
          </div>
        ) : null}

        {pageItems.length > 0 ? (
          <div className="mt-4 divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10 bg-card">
            {pageItems.map((bet) => (
              <BetRow key={bet.id} bet={bet} />
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-ink/15 px-5 py-12 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-full bg-secondary text-ink">
              {tab === 'open' ? (
                <Ticket aria-hidden="true" className="size-5" />
              ) : (
                <ListChecks aria-hidden="true" className="size-5" />
              )}
            </div>
            <h3 className="mt-4 text-balance font-display text-2xl font-extrabold tracking-[-0.04em] text-ink">
              {hasNoBetsAtAll
                ? tab === 'open'
                  ? 'Nothing open right now.'
                  : 'Nothing settled yet.'
                : 'No bets in this slice.'}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">
              {hasNoBetsAtAll
                ? tab === 'open'
                  ? 'The next card lands with the next fixture window. Every banker and Plus 1 is tracked here from the moment it is priced.'
                  : 'Settled picks appear once the graded fixtures load and the final scores are in.'
                : 'Try a different competition or pick filter, or clear them to see the whole ledger again.'}
            </p>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="Previous page"
            className={cn(
              'grid size-11 shrink-0 place-items-center rounded-xl border border-ink/12 bg-card text-ink transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-card',
              focusRing,
            )}
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </button>
          <div className="min-w-0 text-center">
            <p className="font-display text-[15px] font-bold leading-none text-ink">
              Page {currentPage} of {totalPages}
            </p>
            <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
              {filtered.length
                ? `${rangeStart}–${rangeEnd} of ${filtered.length} bets`
                : '0 bets'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= totalPages}
            aria-label="Next page"
            className={cn(
              'grid size-11 shrink-0 place-items-center rounded-xl border border-ink/12 bg-card text-ink transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-card',
              focusRing,
            )}
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
    </section>
  )
}
