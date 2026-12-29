import { ArrowUpRight } from 'lucide-react'
import type { InsiderItem } from '@/lib/types'

function CoverageNote({ item }: { item: InsiderItem }) {
  if (!item.coverage || item.coverage < 2) return null
  return (
    <>
      <span aria-hidden="true">·</span>
      <span className="text-lime">{item.coverage} outlets on it</span>
    </>
  )
}

export function FeaturedStories({ items }: { items: InsiderItem[] }) {
  const stories = items.slice(0, 4)
  if (!stories.length) return null
  const [lead, ...supporting] = stories

  return (
    <section
      id="stories"
      aria-labelledby="stories-title"
      className="mx-auto mt-5 max-w-[1440px] scroll-mt-32 px-4 sm:px-6 lg:mt-6 lg:px-8"
    >
      <div className="paper-shadow overflow-hidden rounded-[28px] bg-ink text-paper">
        <div className="grid gap-0 lg:grid-cols-12">
          <div className="flex min-w-0 flex-col p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="stories-title"
                className="font-mono text-[10px] font-normal uppercase tracking-[0.16em] text-lime"
              >
                Top stories
              </h2>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/55">
                Ranked by the desk, not by clock
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-paper/65">
              <span className="rounded-full bg-lime px-2.5 py-1 text-ink">
                {lead.tag}
              </span>
              <span>{lead.source}</span>
              <span aria-hidden="true">·</span>
              <span>{lead.timeLabel}</span>
              <CoverageNote item={lead} />
            </div>

            <h3 className="mt-3 text-balance font-display text-[clamp(1.85rem,3.6vw,3rem)] font-extrabold leading-[1.02] tracking-[-0.045em]">
              <a
                href={lead.url}
                target="_blank"
                rel="noopener noreferrer"
                className="decoration-lime decoration-2 underline-offset-[6px] transition-colors hover:text-lime hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime focus-visible:ring-offset-4 focus-visible:ring-offset-ink"
              >
                {lead.title}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </h3>

            <div className="mt-7">
              <a
                href={lead.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-lime px-5 text-sm font-bold text-ink transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                Read at {lead.source}
                <ArrowUpRight aria-hidden="true" className="size-4" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </div>
          </div>

          <div className="flex min-w-0 flex-col border-t border-paper/10 lg:col-span-5 lg:border-l lg:border-t-0">
            {supporting.length > 0 ? (
              <ol className="divide-y divide-paper/10">
                {supporting.map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block px-6 py-5 transition-colors hover:bg-paper/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime sm:px-7"
                    >
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[9px] uppercase tracking-[0.1em] text-paper/55">
                        <span className="rounded-full border border-paper/20 px-2 py-0.5 text-paper/80">
                          {item.tag}
                        </span>
                        <span>{item.source}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.timeLabel}</span>
                        <CoverageNote item={item} />
                      </span>
                      <h3 className="mt-2 text-pretty font-display text-[17px] font-bold leading-snug tracking-[-0.02em] text-paper decoration-lime decoration-2 underline-offset-4 group-hover:underline">
                        {item.title}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </h3>
                    </a>
                  </li>
                ))}
              </ol>
            ) : null}

            <p className="mt-auto border-t border-paper/10 px-6 py-4 text-[11px] leading-relaxed text-paper/55 sm:px-7">
              Picked on recency, outlet weight, topic weight and how many
              newsrooms are chasing the same story. Near-duplicate headlines are
              merged into one slot; every link opens the original outlet.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
