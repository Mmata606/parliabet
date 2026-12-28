import { cn } from '@/lib/utils'

const TONE = {
  W: 'bg-lime text-ink',
  D: 'bg-secondary text-muted-foreground',
  L: 'bg-destructive text-ink',
} as const

const SIZE = {
  sm: 'size-3.5 rounded-[4px] text-[8px]',
  md: 'size-[18px] rounded-[5px] text-[9px]',
} as const

export function FormDots({
  form,
  size = 'md',
  className,
}: {
  form: string
  size?: keyof typeof SIZE
  className?: string
}) {
  const results = form
    .toUpperCase()
    .replace(/[^WDL]/g, '')
    .slice(0, 5)
    .split('')

  if (!results.length) return null

  return (
    <span
      role="img"
      aria-label={`Last five: ${results
        .map((result) => (result === 'W' ? 'win' : result === 'D' ? 'draw' : 'loss'))
        .join(', ')}`}
      className={cn('inline-flex shrink-0 items-center gap-0.5', className)}
      title={`Last five: ${results.join(' ')}`}
    >
      {results.map((result, index) => (
        <span
          key={`${result}-${index}`}
          aria-hidden="true"
          className={cn(
            'grid place-items-center font-mono font-medium leading-none',
            SIZE[size],
            TONE[result as keyof typeof TONE] || TONE.D,
          )}
        >
          {result}
        </span>
      ))}
    </span>
  )
}
