import { ratingTone } from '@/lib/ratings'
import { cn } from '@/lib/utils'

const SIZE_CLASSES = {
  sm: 'h-5 min-w-9 px-1.5 text-[10px]',
  md: 'h-6 min-w-11 px-1.5 text-xs',
  lg: 'h-8 min-w-14 px-2 text-base',
} as const

const TONE_CLASSES = {
  high: 'bg-lime text-ink',
  mid: 'bg-amber text-ink',
  low: 'bg-coral text-ink',
} as const

export function RatingBadge({
  rating,
  size = 'md',
  className,
}: {
  rating: number | null | undefined
  size?: keyof typeof SIZE_CLASSES
  className?: string
}) {
  if (rating == null) {
    return (
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-md bg-secondary font-mono font-medium leading-none tracking-[-0.03em] text-muted-foreground',
          SIZE_CLASSES[size],
          className,
        )}
      >
        {'–'}
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-md font-mono font-medium leading-none tracking-[-0.03em]',
        SIZE_CLASSES[size],
        TONE_CLASSES[ratingTone(rating)],
        className,
      )}
    >
      {rating.toFixed(2)}
    </span>
  )
}
