import { cn } from '@/lib/utils'

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      title="Synthetic demonstration data, not real match results"
      className={cn(
        'inline-flex items-center rounded-sm border border-away/40 bg-away/10 px-1.5 py-px font-mono text-[10px] leading-4 tracking-widest text-away uppercase',
        className,
      )}
    >
      Demo
    </span>
  )
}
