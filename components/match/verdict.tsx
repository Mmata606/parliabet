import type { EnrichedFixture } from '@/lib/types'
import { cn } from '@/lib/utils'

export function Verdict({ fixture }: { fixture: EnrichedFixture }) {
  const { prediction } = fixture

  return (
    <section
      aria-labelledby="verdict-title"
      className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 lg:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            The verdict
          </p>
          <h2
            id="verdict-title"
            className="mt-2 max-w-2xl text-balance font-display text-[30px] font-extrabold leading-[0.98] tracking-[-0.05em] sm:text-[38px]"
          >
            {prediction.headline}
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-ink/15 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          Parliabet analysis
        </span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-4 lg:col-span-8">
          {prediction.summary.map((paragraph, index) => (
            <p
              key={index}
              className={cn(
                'text-pretty leading-relaxed',
                index === 0
                  ? 'text-[17px] text-ink'
                  : 'text-[15px] text-muted-foreground',
              )}
            >
              {paragraph}
            </p>
          ))}
        </div>

        <aside className="rounded-2xl bg-secondary/75 p-5 lg:col-span-4">
          <h3 className="font-display text-lg font-extrabold tracking-[-0.03em]">
            What could go wrong
          </h3>
          <ul className="mt-3 space-y-3">
            {prediction.riskNotes.map((note) => (
              <li
                key={note}
                className="flex gap-2.5 text-[13px] leading-relaxed text-muted-foreground"
              >
                <span
                  aria-hidden="true"
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-destructive"
                />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </section>
  )
}
