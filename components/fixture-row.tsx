import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { formatKickoff, pct } from '@/lib/format'
import type { BoardFixture } from '@/lib/types'
import { cn } from '@/lib/utils'
import { FormDots } from './form-dots'
import { TeamLogo } from './team-logo'

function ProbabilityCells({
  fixture,
  compact = false,
}: {
  fixture: BoardFixture
  compact?: boolean
}) {
  const cells = [
    { label: '1', value: fixture.homeWin, selected: fixture.banker.side === 'home' },
    { label: 'X', value: fixture.draw, selected: fixture.banker.side === 'draw' },
    { label: '2', value: fixture.awayWin, selected: fixture.banker.side === 'away' },
  ]

  return (
    <div
      aria-hidden="true"
      className={cn('grid grid-cols-3 gap-1.5', compact && 'gap-1')}
    >
      {cells.map((cell) => (
        <div
          key={cell.label}
          className={cn(
            'rounded-xl px-2 py-2 text-center',
            compact ? 'rounded-lg bg-card/75' : 'bg-secondary',
            cell.selected && 'bg-ink text-paper',
          )}
        >
          <span
            className={cn(
              'block font-mono text-[9px] uppercase leading-none tracking-[0.12em]',
              cell.selected ? 'text-lime' : 'text-muted-foreground',
            )}
          >
            {cell.label}
          </span>
          <span className="mt-1.5 block font-mono text-[13px] font-medium leading-none tracking-[-0.04em]">
            {pct(cell.value)}
          </span>
        </div>
      ))}
    </div>
  )
}

function MatchStatus({
  fixture,
  compact = false,
}: {
  fixture: BoardFixture
  compact?: boolean
}) {
  if (fixture.status === 'in') {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium leading-none text-ink">
        <span
          aria-hidden="true"
          className="size-1.5 animate-pulse rounded-full bg-destructive"
        />
        {fixture.progress || fixture.statusDetail || 'LIVE'}
      </span>
    )
  }

  if (fixture.status === 'post') {
    return (
      <span className="font-mono text-[11px] font-medium uppercase leading-none text-muted-foreground">
        FT
      </span>
    )
  }

  return (
    <span className="flex flex-col gap-0.5">
      <span
        className={cn(
          'font-mono font-medium leading-none tracking-[-0.02em] text-ink',
          compact ? 'text-[13px]' : 'text-sm',
        )}
      >
        {formatKickoff(fixture.date)}
      </span>
      <span className="font-mono text-[8px] uppercase leading-none tracking-[0.1em] text-muted-foreground">
        SAST
      </span>
    </span>
  )
}

function PickChips({ fixture }: { fixture: BoardFixture }) {
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
      <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-ink py-1 pl-2.5 pr-2.5 text-[11px] font-semibold leading-none text-paper">
        <span className="font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-lime">
          Banker
        </span>
        <span className="truncate">
          {fixture.banker.shortLabel} · {pct(fixture.banker.probability)}
        </span>
      </span>
      <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-lime py-1 pl-2.5 pr-2.5 text-[11px] font-semibold leading-none text-ink">
        <span className="font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-ink/60">
          Plus 1
        </span>
        <span className="truncate">
          {fixture.plusOne.shortLabel} · {pct(fixture.plusOne.probability)}
        </span>
      </span>
    </div>
  )
}

export function FixtureRow({
  fixture,
  showLeague = false,
}: {
  fixture: BoardFixture
  showLeague?: boolean
}) {
  const statusLabel =
    fixture.status === 'in'
      ? `Live, ${fixture.progress || fixture.statusDetail}`
      : fixture.status === 'post'
        ? `Full time, ${fixture.homeScore ?? 0}–${fixture.awayScore ?? 0}`
        : `${formatKickoff(fixture.date)} SAST`

  const label = `${fixture.home.name} versus ${fixture.away.name}, ${fixture.leagueShortName}, ${statusLabel}. Banker: ${fixture.banker.label} at ${pct(fixture.banker.probability)}. Plus 1: ${fixture.plusOne.label} at ${pct(fixture.plusOne.probability)}. Open the full read.`

  return (
    <Link
      href={`/match/${fixture.id}`}
      aria-label={label}
      className="group block border-b border-ink/10 px-4 py-4 transition-colors last:border-b-0 hover:bg-secondary/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6"
    >
      {/* Desktop */}
      <div className="hidden items-center gap-4 md:grid md:grid-cols-[56px_minmax(0,1fr)_252px_20px]">
        <div className="min-w-0">
          <MatchStatus fixture={fixture} />
          {showLeague ? (
            <span className="mt-1.5 block truncate font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground">
              {fixture.leagueShortName}
            </span>
          ) : null}
        </div>

        <div className="min-w-0">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
            <div className="flex min-w-0 items-center justify-end gap-2.5">
              <span className="min-w-0 text-right">
                <span className="block truncate font-display text-[15px] font-bold leading-tight tracking-[-0.018em] text-ink">
                  {fixture.home.shortName}
                </span>
                <FormDots form={fixture.home.form} size="sm" className="mt-1 justify-end" />
              </span>
              <TeamLogo src={fixture.home.logo} name={fixture.home.name} size="md" />
            </div>

            {fixture.status === 'pre' ? (
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                vs
              </span>
            ) : (
              <span className="rounded-lg bg-ink px-2.5 py-1.5 font-mono text-sm font-medium leading-none text-paper">
                {fixture.homeScore ?? 0}–{fixture.awayScore ?? 0}
              </span>
            )}

            <div className="flex min-w-0 items-center gap-2.5">
              <TeamLogo src={fixture.away.logo} name={fixture.away.name} size="md" />
              <span className="min-w-0">
                <span className="block truncate font-display text-[15px] font-bold leading-tight tracking-[-0.018em] text-ink">
                  {fixture.away.shortName}
                </span>
                <FormDots form={fixture.away.form} size="sm" className="mt-1" />
              </span>
            </div>
          </div>

          <PickChips fixture={fixture} />
        </div>

        <ProbabilityCells fixture={fixture} />

        <ChevronRight
          aria-hidden="true"
          className="size-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
        />
      </div>

      {/* Mobile */}
      <div className="md:hidden">
        <div className="flex items-start gap-3">
          <div className="w-12 shrink-0 pt-0.5">
            <MatchStatus fixture={fixture} compact />
            {showLeague ? (
              <span className="mt-1.5 block truncate font-mono text-[8px] uppercase tracking-[0.08em] text-muted-foreground">
                {fixture.leagueCode}
              </span>
            ) : null}
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            {[fixture.home, fixture.away].map((team) => (
              <div key={team.name} className="flex min-w-0 items-center gap-2">
                <TeamLogo src={team.logo} name={team.name} size="sm" />
                <span className="min-w-0 flex-1 truncate font-display text-[15px] font-bold leading-tight tracking-[-0.018em] text-ink">
                  {team.shortName}
                </span>
                <FormDots
                  form={team.form}
                  size="sm"
                  className="hidden min-[400px]:inline-flex"
                />
              </div>
            ))}
          </div>

          <div className="flex shrink-0 flex-col items-end gap-2">
            {fixture.status === 'pre' ? (
              <ChevronRight
                aria-hidden="true"
                className="size-4 text-muted-foreground/70 transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
              />
            ) : (
              <span className="rounded-lg bg-ink px-2 py-1.5 font-mono text-[13px] font-medium leading-none text-paper">
                {fixture.homeScore ?? 0}–{fixture.awayScore ?? 0}
              </span>
            )}
          </div>
        </div>

        <div className="mt-3 rounded-2xl bg-secondary/70 p-1.5">
          <ProbabilityCells fixture={fixture} compact />
        </div>

        <PickChips fixture={fixture} />
      </div>
    </Link>
  )
}
