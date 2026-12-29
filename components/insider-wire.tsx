import { ArrowUpRight } from 'lucide-react'
import type { InsiderItem } from '@/lib/types'
import { cn } from '@/lib/utils'

export function InsiderWire({
  items,
  className,
  id,
  title = 'The Wire',
  compact = false,
}: {
  items: InsiderItem[]
  className?: string
  id?: string
  title?: string
  compact?: boolean
}) {
  const ranked = items.slice(0, compact ? 4 : 5)

  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      className={cn(
        'scroll-mt-40 overflow-hidden rounded-3xl border border-ink/10 bg-card paper-shadow lg:scroll-mt-28',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4 px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Reporters we monitor
          </p>
          <h2
            id={id ? `${id}-title` : undefined}
            className="mt-1.5 font-display text-2xl font-extrabold leading-none tracking-[-0.045em]"
          >
            {title}
          </h2>
        </div>
        <span className="mt-0.5 shrink-0 rounded-full border border-ink/15 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          As reported
        </span>
      </div>

      <p className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground sm:px-6">
        Romano, Ornstein and the wider press — ordered by how much heat a story
        is carrying, not just how new it is, and linked to the original outlet.
        No invented quotes.
      </p>

      {ranked.length > 0 ? (
        <ul className="border-t border-ink/10">
          {ranked.map((item) => (
            <li key={item.id} id={item.id} className="border-b border-ink/10 last:border-b-0">
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block px-5 py-4 transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-lime">
                    {item.tag}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                    {item.source}
                  </span>
                  <span className="text-muted-foreground/50" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                    {item.timeLabel}
                  </span>
                  {item.coverage && item.coverage > 1 ? (
                    <>
                      <span className="text-muted-foreground/50" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-moss">
                        {item.coverage} outlets
                      </span>
                    </>
                  ) : null}
                </div>
                <h3 className="mt-2 text-pretty font-display text-[15px] font-semibold leading-snug tracking-[-0.012em] text-ink decoration-2 underline-offset-4 group-hover:underline">
                  {item.title}
                  <span className="sr-only"> (opens in a new tab)</span>
                </h3>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-moss group-hover:text-ink">
                  Read at {item.source}
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <div className="border-t border-ink/10 px-5 py-6 text-sm leading-relaxed text-muted-foreground sm:px-6">
          No fresh headlines came back. The model never depends on transfer
          chatter, so the read stands on the data.
        </div>
      )}

      <div className="bg-secondary/70 px-5 py-3.5 sm:px-6">
        <p className="text-xs leading-relaxed text-muted-foreground">
          <span className="font-semibold text-ink">Desk note:</span> the model
          prices table output and form, not unconfirmed reports. Open the source
          before treating a headline as team news.
        </p>
      </div>
    </section>
  )
}
