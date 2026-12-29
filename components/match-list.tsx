import { MatchRow } from '@/components/match-row'
import { sastDateKey, sastLongDate } from '@/lib/engine'
import type { BoardAnalysis } from '@/lib/queries'

export function MatchList({ analyses }: { analyses: BoardAnalysis[] }) {
  const groups = new Map<string, BoardAnalysis[]>()
  for (const analysis of analyses) {
    const key = sastDateKey(analysis.match.kickoff)
    const list = groups.get(key) ?? []
    list.push(analysis)
    groups.set(key, list)
  }

  return (
    <div className="flex flex-col gap-6">
      {Array.from(groups.entries()).map(([date, items]) => (
        <section key={date} aria-label={`Fixtures on ${sastLongDate(items[0].match.kickoff)}`}>
          <div className="flex items-center gap-3 px-1">
            <h3 className="font-mono text-xs tracking-[0.16em] text-muted-foreground uppercase">
              {sastLongDate(items[0].match.kickoff)}
            </h3>
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
            <span className="font-mono text-[11px] text-muted-foreground tabular">
              {items.length} {items.length === 1 ? 'fixture' : 'fixtures'}
            </span>
          </div>
          <div className="panel mt-2 overflow-hidden rounded-lg">
            {items.map((analysis) => (
              <MatchRow key={analysis.match.id} analysis={analysis} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
