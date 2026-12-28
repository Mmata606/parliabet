import { ArrowUpRight } from 'lucide-react'
import { SPONSORS, SPONSOR_DISCLOSURE, type Sponsor } from '@/lib/sponsors'
import { cn } from '@/lib/utils'

function SponsorLink({
  sponsor,
  variant,
}: {
  sponsor: Sponsor
  variant: 'panel' | 'inline'
}) {
  if (variant === 'inline') {
    return (
      <a
        href={sponsor.url}
        target="_blank"
        rel="sponsored noopener noreferrer"
        aria-label={`Sponsored: ${sponsor.name} — ${sponsor.tagline} (opens in new tab)`}
        className="group flex min-w-[184px] flex-1 items-center gap-3 rounded-xl border border-ink/10 bg-background/60 px-3 py-2.5 transition-colors hover:border-ink/25 hover:bg-lime/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
      >
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink font-mono text-[11px] font-medium tracking-wide text-lime"
        >
          {sponsor.monogram}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-sm font-bold tracking-tight text-ink">
            {sponsor.name}
          </span>
          <span className="block truncate text-[11px] text-muted-foreground">
            Get the app
          </span>
        </span>
        <ArrowUpRight
          aria-hidden="true"
          className="size-4 shrink-0 text-moss transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
        />
      </a>
    )
  }

  return (
    <a
      href={sponsor.url}
      target="_blank"
      rel="sponsored noopener noreferrer"
      aria-label={`Sponsored: ${sponsor.name} — ${sponsor.tagline} (opens in new tab)`}
      className="group flex items-center gap-3 rounded-xl border border-paper/10 bg-paper/[0.06] px-3 py-3 transition-colors hover:border-lime/45 hover:bg-paper/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
    >
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-lg bg-lime font-mono text-xs font-medium tracking-wide text-ink"
      >
        {sponsor.monogram}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="font-display text-[15px] font-bold tracking-tight text-paper">
            {sponsor.name}
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/60">
            {sponsor.meta}
          </span>
        </span>
        <span className="mt-0.5 block truncate text-xs text-paper/60">
          {sponsor.tagline}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-paper/10 px-2.5 py-1 text-[11px] font-semibold text-paper transition-colors group-hover:bg-lime group-hover:text-ink">
        Get app
        <ArrowUpRight aria-hidden="true" className="size-3.5" />
      </span>
    </a>
  )
}

export function SponsorSlot({
  variant = 'panel',
  className,
  title,
  sponsors = SPONSORS,
}: {
  variant?: 'panel' | 'inline'
  className?: string
  title?: string
  sponsors?: Sponsor[]
}) {
  if (variant === 'inline') {
    return (
      <aside
        aria-label="Sponsored operator apps"
        className={cn(
          'rounded-2xl border border-ink/10 bg-card p-4 paper-shadow',
          className,
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-ink px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-lime">
              Sponsored
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              App desk · 18+
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground">
            T&amp;Cs apply
          </span>
        </div>
        <div className="no-scrollbar -mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
          {sponsors.map((sponsor) => (
            <SponsorLink key={sponsor.name} sponsor={sponsor} variant="inline" />
          ))}
        </div>
      </aside>
    )
  }

  return (
    <aside
      aria-label="Sponsored operator apps"
      className={cn(
        'overflow-hidden rounded-3xl bg-ink p-5 text-paper paper-shadow',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
            Sponsored · Download desk
          </p>
          <h2 className="mt-2 font-display text-2xl font-extrabold leading-[1.05] tracking-[-0.04em] text-paper">
            {title || 'Take the card with you.'}
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-paper/20 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-paper/70">
          18+
        </span>
      </div>
      <p className="mt-2.5 text-sm leading-relaxed text-paper/60">
        Operator apps for checking live prices. Sponsored placements never
        change the model.
      </p>
      <div className="mt-4 space-y-2">
        {sponsors.map((sponsor) => (
          <SponsorLink key={sponsor.name} sponsor={sponsor} variant="panel" />
        ))}
      </div>
      <p className="mt-3.5 font-mono text-[9px] uppercase tracking-[0.12em] text-paper/60">
        {SPONSOR_DISCLOSURE}
      </p>
    </aside>
  )
}
