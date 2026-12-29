import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex min-h-[62vh] max-w-[1440px] items-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="turf-stripes rounded-[28px] bg-lime p-7 text-ink sm:p-10 lg:col-span-7 lg:p-12">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/60">
              404 · Off the card
            </p>
            <h1 className="mt-5 text-balance font-display text-[clamp(2.6rem,7vw,5rem)] font-extrabold leading-[0.9] tracking-[-0.065em]">
              This fixture isn&apos;t on the sheet.
            </h1>
            <p className="mt-5 max-w-lg text-pretty text-base leading-relaxed text-ink/75">
              The match may have moved outside the modelled window, or the link
              may be incomplete. The live card has every fixture currently in
              range.
            </p>
            <Link
              href="/#fixtures"
              className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-paper transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-lime"
            >
              Back to the card
              <ArrowUpRight aria-hidden="true" className="size-4 text-lime" />
            </Link>
          </div>
          <div className="flex flex-col justify-between rounded-[28px] bg-ink p-7 text-paper sm:p-10 lg:col-span-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
              Parliabet matchday desk
            </p>
            <p className="mt-10 text-balance font-display text-3xl font-extrabold leading-[0.98] tracking-[-0.045em]">
              Every fixture on the current sheet is one click away.
            </p>
            <p className="mt-5 text-sm leading-relaxed text-paper/65">
              Live card, model banker, Plus 1 list and the full goal matrix.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
