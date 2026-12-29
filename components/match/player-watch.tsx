import { pct } from '@/lib/format'
import type { EnrichedFixture, PlayerWatch as PlayerWatchItem } from '@/lib/types'
import { TeamLogo } from '../team-logo'

const POSITION_NAMES: Record<string, string> = {
  G: 'Goalkeeper',
  D: 'Defender',
  M: 'Midfielder',
  F: 'Forward',
}

function PlayerList({
  players,
  teamName,
}: {
  players: PlayerWatchItem[]
  teamName: string
}) {
  if (!players.length) {
    return (
      <p className="mt-4 rounded-2xl bg-secondary/65 p-4 text-xs leading-relaxed text-muted-foreground">
        The roster feed did not return season output for {teamName}. No
        estimates have been substituted.
      </p>
    )
  }

  return (
    <ol className="mt-3 divide-y divide-ink/10">
      {players.map((player) => (
        <li key={player.id} className="py-3.5 first:pt-1 last:pb-0">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary font-mono text-[11px] font-medium text-ink">
              {player.jersey || '—'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-[15px] font-bold leading-tight tracking-[-0.02em] text-ink">
                {player.name}
              </p>
              <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                {POSITION_NAMES[player.position] || player.position} ·{' '}
                {player.appearances} apps · {player.goals}G {player.assists}A
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-mono text-lg font-medium leading-none tracking-[-0.05em] text-ink">
                {player.impact.toFixed(2)}
              </p>
              <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.1em] text-muted-foreground">
                PBL rating
              </p>
            </div>
          </div>
          <div className="ml-12 mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-lime ring-1 ring-inset ring-ink/10"
              style={{ width: `${Math.round(player.impact * 10)}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  )
}

export function PlayerWatch({
  fixture,
  homePlayers,
  awayPlayers,
}: {
  fixture: EnrichedFixture
  homePlayers: PlayerWatchItem[]
  awayPlayers: PlayerWatchItem[]
}) {
  return (
    <section
      aria-labelledby="players-title"
      className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 lg:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Player watch
          </p>
          <h2
            id="players-title"
            className="mt-2 text-balance font-display text-3xl font-extrabold leading-[0.96] tracking-[-0.05em] sm:text-[38px]"
          >
            The output leaders.
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-ink/15 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          PBL form rating
        </span>
      </div>

      <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
        A 10-point form rating built from current-season appearances, goals,
        assists and shot or save output. It is the same number carried on the
        lineups pitch: a season-form guide, not a live match rating.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-secondary/65 p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <TeamLogo src={fixture.home.logo} name={fixture.home.name} size="md" />
            <div className="min-w-0">
              <h3 className="truncate font-display text-lg font-extrabold leading-none tracking-[-0.03em]">
                {fixture.home.shortName}
              </h3>
              <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                {fixture.home.points} pts · {pct(fixture.prediction.homeWin)} win
              </p>
            </div>
          </div>
          <PlayerList players={homePlayers} teamName={fixture.home.name} />
        </div>

        <div className="rounded-2xl bg-secondary/65 p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <TeamLogo src={fixture.away.logo} name={fixture.away.name} size="md" />
            <div className="min-w-0">
              <h3 className="truncate font-display text-lg font-extrabold leading-none tracking-[-0.03em]">
                {fixture.away.shortName}
              </h3>
              <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                {fixture.away.points} pts · {pct(fixture.prediction.awayWin)} win
              </p>
            </div>
          </div>
          <PlayerList players={awayPlayers} teamName={fixture.away.name} />
        </div>
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
        The Parliabet form rating is our own calculation from ESPN season
        output. SofaScore ratings are not connected here, so they are not shown
        or imitated.
      </p>
    </section>
  )
}
