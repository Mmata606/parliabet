import { cn } from '@/lib/utils'

const FRAME_SIZES = {
  sm: 'size-6',
  md: 'size-8',
  lg: 'size-10',
  xl: 'size-14',
} as const

const IMAGE_SIZES = {
  sm: 16,
  md: 22,
  lg: 28,
  xl: 40,
} as const

export function TeamLogo({
  src,
  name,
  size = 'md',
  className,
}: {
  src: string
  name: string
  size?: keyof typeof FRAME_SIZES
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-card ring-1 ring-ink/10',
        FRAME_SIZES[size],
        className,
      )}
    >
      {src ? (
        <img
          src={src}
          alt={`${name} crest`}
          width={IMAGE_SIZES[size]}
          height={IMAGE_SIZES[size]}
          loading="lazy"
          decoding="async"
          className="size-[72%] object-contain"
        />
      ) : (
        <span
          aria-hidden="true"
          className="font-display text-[10px] font-extrabold text-ink"
        >
          {name.slice(0, 2).toUpperCase()}
        </span>
      )}
    </span>
  )
}
