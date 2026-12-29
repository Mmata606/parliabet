import Link from 'next/link'
import {
  CalendarDays,
  ChevronRight,
  MapPin,
  RefreshCw,
  Tv,
} from 'lucide-react'
import {
  formatEyebrowDate,
  formatKickoff,
  formatUpdatedAt,
  pct,
} from '@/lib/format'
import type { EnrichedFixture } from '@/lib/types'
import { TeamLogo } from '../team-logo'

function FactRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof CalendarDays
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-ink">
        <Icon aria-hidden="true" className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </dt>
        <dd className="mt-1 text-sm font-semibold leading-snug text-ink">
          {children}
        </dd>
      </div>
    </div>
  )
}

export function MatchFacts({
  fixture,
  generatedAt,
}: {
  fixture: EnrichedFixture
  generatedAt: string
}) {
  return (
    <section
      aria-labelledby="facts-title"
      className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6"
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        Match file
      </p>
      <h2
        id="facts-title"
        className="mt-1.5 font-display text-2xl font-extrabold leading-none tracking-[-0.045em]"
      >
        The details.
      </h2>

      <dl className="mt-5 divide-y divide-ink/10">
        <FactRow icon={CalendarDays} label="Competition">
          {fixture.leagueShortName}
        </FactRow>
        <FactRow icon={CalendarDays} label="Date & kickoff">
          {formatEyebrowDate(fixture.dateKey)} · {formatKickoff(fixture.date)} SAST
        </FactRow>
        <FactRow icon={MapPin} label="Venue">
          {fixture.venue || 'To be confirmed'}
          {fixture.city ? `, ${fixture.city}` : ''}
        </FactRow>
        {fixture.broadcast ? (
          <FactRow icon={Tv} label="Broadcast">
            {fixture.broadcast}
          </FactRow>
        ) : null}
        <FactRow icon={RefreshCw} label="Model & feed">
          {fixture.prediction.version} · pre-lineup
          <span className="mt-1 block text-xs font-normal leading-relaxed text-muted-foreground">
            ESPN tables, form and fixtures. Updated {formatUpdatedAt(generatedAt)} SAST.
          </span>
        </FactRow>
      </dl>

      {fixture.oddsLabel || typeof fixture.oddsTotal === 'number' ? (
        <div className="mt-4 rounded-2xl bg-secondary/70 p-4">
          <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
            Market check · ESPN line
          </p>
          <p className="mt-1.5 font-display text-base font-extrabold tracking-[-0.02em] text-ink">
            {fixture.oddsLabel || 'Line available'}
            {typeof fixture.oddsTotal === 'number'
              ? ` · O/U ${fixture.oddsTotal}`
              : ''}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            Shown for context only. Bookmaker prices are not an input to the
            Parliabet model.
          </p>
        </div>
      ) : null}
    </section>
  )
}

export function RelatedReads({ related }: { related: EnrichedFixture[] }) {
  if (!related.length) return null

  return (
    <section
      aria-labelledby="more-reads-title"
      className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6"
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        More from the card
      </p>
      <h2
        id="more-reads-title"
        className="mt-1.5 font-display text-2xl font-extrabold leading-none tracking-[-0.045em]"
      >
        Other strong reads.
      </h2>

      <ul className="mt-4 divide-y divide-ink/10">
        {related.map((fixture) => (
          <li key={fixture.id}>
            <Link
              href={`/match/${fixture.id}`}
              className="group flex items-center gap-3 py-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex shrink-0 items-center">
                <TeamLogo src={fixture.home.logo} name={fixture.home.name} size="sm" />
                <TeamLogo
                  src={fixture.away.logo}
                  name={fixture.away.name}
                  size="sm"
                  className="-ml-1.5"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-sm font-bold tracking-[-0.02em] text-ink">
                  {fixture.home.shortName}{' '}
                  <span className="font-semibold text-muted-foreground">v</span>{' '}
                  {fixture.away.shortName}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                  {fixture.prediction.banker.label} · {pct(fixture.prediction.banker.probability)}
                </span>
              </span>
              <ChevronRight
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
