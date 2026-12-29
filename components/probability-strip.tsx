import { formatPercent } from '@/lib/format'
import { cn } from '@/lib/utils'

type ProbabilityStripProps = {
  home: number
  draw: number
  away: number
  className?: string
  label?: string
}

export function ProbabilityStrip({ home, draw, away, className, label }: ProbabilityStripProps) {
  const description =
    label ??
    `Home win ${formatPercent(home)}, draw ${formatPercent(draw)}, away win ${formatPercent(away)}`

  return (
    <div
      role="img"
      aria-label={description}
      className={cn('flex h-1.5 w-full overflow-hidden rounded-full bg-secondary', className)}
    >
      <span className="bg-home" style={{ width: `${Math.max(home * 100, 0)}%` }} />
      <span className="bg-draw" style={{ width: `${Math.max(draw * 100, 0)}%` }} />
      <span className="bg-away" style={{ width: `${Math.max(away * 100, 0)}%` }} />
    </div>
  )
}
