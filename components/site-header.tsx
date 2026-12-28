import Link from 'next/link'
import { ArrowDownRight } from 'lucide-react'
import { dateKeyInTimeZone, formatEyebrowDate } from '@/lib/format'
import { cn } from '@/lib/utils'

const NAV_LINKS = [
  { href: '/#fixtures', label: 'The card' },
  { href: '/#plus-one', label: 'Plus 1' },
  { href: '/#wire', label: 'The Wire' },
  { href: '/#model', label: 'The model' },
]

export function Logo({
  tone = 'light',
  compact = false,
  href = '/',
  prefetch,
}: {
  tone?: 'light' | 'dark'
  compact?: boolean
  href?: string
  prefetch?: boolean
}) {
  return (
    <Link
      href={href}
      prefetch={prefetch}
      aria-label="Parliabet home"
      className="group inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <span
        aria-hidden="true"
        className="grid size-9 place-items-center rounded-[11px] bg-lime font-display text-[23px] font-black leading-none tracking-[-0.12em] text-ink shadow-[inset_0_0_0_1px_rgb(18_36_27/0.12)]"
      >
        P<span className="text-[15px]">.</span>
      </span>
      <span
        className={cn(
          'font-display text-[22px] font-extrabold uppercase leading-none tracking-[-0.055em]',
          tone === 'dark' ? 'text-paper' : 'text-ink',
          compact && 'text-xl',
        )}
      >
        Parliabet
      </span>
    </Link>
  )
}

export function SiteHeader() {
  const todayKey = dateKeyInTimeZone()

  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-background/92 backdrop-blur-md supports-[backdrop-filter]:bg-background/85">
      <div className="bg-ink text-lime">
        <div className="mx-auto flex h-8 max-w-[1440px] items-center justify-between gap-4 px-4 font-mono text-[10px] uppercase tracking-[0.15em] sm:px-6 lg:px-8">
          <span>{formatEyebrowDate(todayKey)}</span>
          <span className="hidden text-paper/70 md:inline">
            Poisson match model · PBL 2.4 · All times SAST
          </span>
          <span className="text-paper/75">18+ · Play responsibly</span>
        </div>
      </div>

      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo prefetch={false} />

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className="rounded-full px-3.5 py-2 text-sm font-semibold text-ink/78 transition-colors hover:bg-secondary hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Link
          href="/#fixtures"
          prefetch={false}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-paper transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span className="hidden sm:inline">Open full card</span>
          <span className="sm:hidden">Full card</span>
          <ArrowDownRight aria-hidden="true" className="size-4 text-lime" />
        </Link>
      </div>

      <div className="border-t border-ink/10 lg:hidden">
        <nav
          aria-label="Sections"
          className="no-scrollbar mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-4 py-2 sm:px-6"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className="whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold text-ink/75 transition-colors hover:bg-secondary hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
