'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  Layers,
  Menu,
  Newspaper,
  Radio,
  ShieldCheck,
  Table2,
  Ticket,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Logo } from './logo'
import { cn } from '@/lib/utils'

type MenuLink = {
  href: string
  label: string
  icon: LucideIcon
}

const MATCHDAY_LINKS: MenuLink[] = [
  { href: '/#stories', label: 'Top stories', icon: Newspaper },
  { href: '/#fixtures', label: 'The card', icon: CalendarDays },
  { href: '/#plus-one', label: 'Plus 1', icon: Layers },
  { href: '/#wire', label: 'The Wire', icon: Radio },
]

const DESK_LINKS: MenuLink[] = [
  { href: '/my-bets', label: 'My bets', icon: Ticket },
  { href: '/standings', label: 'Standings & stats', icon: Table2 },
  { href: '/#model', label: 'How the model works', icon: BookOpen },
  { href: '/#responsible', label: 'Responsible gaming', icon: ShieldCheck },
]

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'

function MenuGroup({
  title,
  links,
  onNavigate,
}: {
  title: string
  links: MenuLink[]
  onNavigate: () => void
}) {
  return (
    <div>
      <p className="px-1 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
        {title}
      </p>
      <ul className="mt-2 divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10 bg-card">
        {links.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              prefetch={false}
              onClick={onNavigate}
              className="group flex h-14 items-center gap-3.5 px-4 text-ink transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={2.1} />
              <span className="min-w-0 flex-1 truncate text-[15px] font-bold tracking-[-0.01em]">
                {label}
              </span>
              <ChevronRight
                aria-hidden="true"
                className="size-4 shrink-0 text-ink/55 transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function SiteMenu() {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return

    const trigger = triggerRef.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        return
      }
      if (event.key !== 'Tab') return

      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE)
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      trigger?.focus()
    }
  }, [open])

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Open menu"
        className="grid size-10 shrink-0 place-items-center rounded-full border border-ink/15 bg-card text-ink transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <Menu aria-hidden="true" className="size-5" />
      </button>

      {open
        ? createPortal(
            // The header uses backdrop-filter, which becomes the containing
            // block for fixed children, so the sheet is portaled to <body>.
            <div className="fixed inset-0 z-[80]">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close menu"
            onClick={close}
            className="absolute inset-0 h-full w-full cursor-default bg-ink/55 backdrop-blur-[2px] animate-in fade-in-0 duration-200"
          />

          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Parliabet menu"
            className="absolute inset-y-0 left-0 flex w-full max-w-[430px] flex-col overflow-hidden bg-background shadow-[0_30px_80px_-20px_rgb(0_0_0/0.55)] animate-in slide-in-from-left duration-300 ease-out"
          >
            <div className="shrink-0 bg-ink px-4 pb-4 pt-3 text-paper">
              <div className="flex items-center gap-2.5">
                <button
                  ref={closeRef}
                  type="button"
                  onClick={close}
                  aria-label="Close menu"
                  className="grid size-10 shrink-0 place-items-center rounded-xl bg-paper/10 text-paper transition-colors hover:bg-paper/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
                >
                  <X aria-hidden="true" className="size-5" />
                </button>
                <Logo tone="dark" />
                <div className="ml-auto hidden items-center gap-2 rounded-xl border border-paper/12 bg-paper/[0.06] px-3 py-1.5 sm:flex">
                  <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-paper/50">
                    Model
                  </span>
                  <span className="font-mono text-[13px] font-medium leading-none text-lime">
                    PBL 2.4
                  </span>
                </div>
                <Link
                  href="/#fixtures"
                  prefetch={false}
                  onClick={close}
                  className="inline-flex h-10 shrink-0 items-center rounded-xl bg-lime px-3.5 text-sm font-extrabold text-ink transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                >
                  Full card
                </Link>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-ink/10 bg-card px-4 py-4">
              <div className="min-w-0">
                <p className="text-balance font-display text-[22px] font-extrabold leading-none tracking-[-0.045em] text-ink">
                  Welcome to Parliabet
                </p>
                <p className="mt-1.5 text-[13px] font-medium text-muted-foreground">
                  Read the card. Track every pick.
                </p>
              </div>
              <span className="grid size-11 shrink-0 place-items-center rounded-full border border-ink/12 bg-secondary font-mono text-[11px] font-medium text-ink">
                18+
              </span>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
              <nav aria-label="Menu" className="flex flex-col gap-5">
                <MenuGroup title="Matchday desk" links={MATCHDAY_LINKS} onNavigate={close} />
                <MenuGroup title="Your desk" links={DESK_LINKS} onNavigate={close} />
              </nav>

              <div className="mt-5 rounded-2xl border border-ink/10 bg-card p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                      Price format
                    </p>
                    <p className="mt-1.5 text-[15px] font-bold leading-none text-ink">
                      Fair decimal odds
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-ink px-2.5 py-1 font-mono text-[10px] font-medium text-lime">
                    1 ÷ probability
                  </span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  Every price on the card is the model&apos;s own probability with no
                  bookmaker margin built in.
                </p>
              </div>

              <p className={cn('mt-4 text-center text-[11px] leading-relaxed text-muted-foreground')}>
                <span className="font-semibold text-ink">18+.</span> Play responsibly.
                Parliabet publishes probabilities and analysis, not bookmaker odds.
              </p>
            </div>
          </div>
        </div>,
            document.body,
          )
        : null}
    </>
  )
}
