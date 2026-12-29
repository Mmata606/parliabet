import Link from 'next/link'
import { formatKickoff, formatShortDate, pct } from '@/lib/format'
import type { LedgerBet } from '@/lib/types'
import { cn } from '@/lib/utils'
import { TeamLogo } from './team-logo'

const ROLE_LABEL = { banker: 'Banker', plus1: 'Plus 1' } as const

function profitLabel(profit: number): string {
  return `${profit > 0 ? '+' : '−'}${Math.abs(profit).toFixed(2)} u`
}

export function BetRow({ bet }: { bet: LedgerBet }) {
  const won = bet.won === true
  const score =
    bet.status === 'pre' ? null : `${bet.homeScore ?? 0}–${bet.awayScore ?? 0}`
  const profit = bet.profit ?? 0
  const roleLabel = ROLE_LABEL[bet.role]

  const statusLabel =
    bet.status === 'in'
      ? `Live, ${bet.progress || bet.statusDetail || 'in play'}`
      : bet.status === 'post'
        ? `Full time, ${score}`
        : `${formatKickoff(bet.date)} SAST`
  const outcomeLabel = bet.settled
    ? won
      ? 'Settled, won'
      : 'Settled, lost'
    : 'Open'

  return (
    <Link
      href={`/match/${bet.fixtureId}`}
      prefetch={false}
      aria-label={`${bet.homeName} versus ${bet.awayName}, ${bet.leagueShortName}, ${statusLabel}. ${roleLabel}: ${bet.selection} at ${pct(bet.probability)} (${bet.fairOdds.toFixed(2)} fair odds). ${outcomeLabel}. Open the match read.`}
      className="group block px-4 py-4 transition-colors hover:bg-secondary/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6"
    >
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_216px] md:items-center md:gap-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
            <span className="inline-flex h-5 items-center rounded-md bg-ink px-1.5 text-[9px] text-lime">
              {bet.leagueCode}
            </span>
            <span className="truncate">{bet.leagueShortName}</span>
            <span aria-hidden="true">·</span>
            <span>{formatShortDate(bet.dateKey)}</span>
            <span aria-hidden="true">·</span>
            {bet.status === 'in' ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                <span
                  aria-hidden="true"
                  className="size-1.5 animate-pulse rounded-full bg-destructive"
                />
                {bet.progress || bet.statusDetail || 'Live'}
              </span>
            ) : (
              <span>
                {bet.status === 'post'
                  ? bet.statusDetail || 'FT'
                  : `${formatKickoff(bet.date)} SAST`}
              </span>
            )}
          </div>

          <div className="mt-2.5 flex min-w-0 items-center gap-2">
            <span className="flex shrink-0 items-center">
              <TeamLogo src={bet.homeLogo} name={bet.homeName} size="sm" />
              <TeamLogo
                src={bet.awayLogo}
                name={bet.awayName}
                size="sm"
                className="-ml-1.5"
              />
            </span>
            <p className="min-w-0 truncate font-display text-[15px] font-bold leading-none tracking-[-0.02em] text-ink">
              {bet.homeShort}{' '}
              <span className="font-semibold text-muted-foreground">v</span>{' '}
              {bet.awayShort}
            </p>
            {score ? (
              <span className="ml-auto shrink-0 rounded-lg bg-ink px-2 py-1.5 font-mono text-[12px] font-medium leading-none text-paper">
                {score}
              </span>
            ) : null}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span
              className={cn(
                'inline-flex h-6 items-center rounded-full px-2.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em]',
                bet.role === 'banker' ? 'bg-ink text-lime' : 'bg-lime text-ink',
              )}
            >
              {roleLabel}
            </span>
            <p className="min-w-0 text-balance font-display text-[18px] font-extrabold leading-tight tracking-[-0.035em] text-ink">
              {bet.selection}
            </p>
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
              {pct(bet.probability)} · {bet.fairOdds.toFixed(2)} fair
            </span>
          </div>
        </div>

        {bet.settled ? (
          <div className="flex items-center justify-between gap-3 border-t border-ink/10 pt-3 md:justify-end md:border-t-0 md:pt-0">
            <div className="text-right">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                {won ? 'Return at fair odds' : 'Stake lost'}
              </p>
              <p
                className={cn(
                  'mt-1.5 font-display text-[21px] font-extrabold leading-none tracking-[-0.04em]',
                  won ? 'text-ink' : 'text-muted-foreground',
                )}
              >
                {profitLabel(profit)}
              </p>
            </div>
            <span
              className={cn(
                'inline-flex h-10 w-[66px] shrink-0 items-center justify-center rounded-xl text-sm font-extrabold tracking-[-0.01em]',
                won
                  ? 'bg-ink text-lime'
                  : 'bg-destructive text-destructive-foreground',
              )}
            >
              {won ? 'Won' : 'Lost'}
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 border-t border-ink/10 pt-3 md:justify-end md:border-t-0 md:pt-0">
            <div className="text-right">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                Fair odds
              </p>
              <p className="mt-1.5 font-display text-[21px] font-extrabold leading-none tracking-[-0.04em] text-ink">
                {bet.fairOdds.toFixed(2)}
              </p>
            </div>
            <span className="inline-flex h-10 shrink-0 flex-col items-end justify-center rounded-xl border border-ink/12 bg-secondary/70 px-3 leading-none">
              <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-muted-foreground">
                1.00 u staked
              </span>
              <span className="mt-1 font-mono text-[12px] font-medium text-ink">
                returns {bet.fairOdds.toFixed(2)}
              </span>
            </span>
          </div>
        )}
      </div>
    </Link>
  )
}
