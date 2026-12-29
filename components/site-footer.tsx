import Link from 'next/link'
import { Logo } from './logo'

const FOOTER_LINKS = [
  { href: '/#fixtures', label: 'Fixtures & scores' },
  { href: '/#plus-one', label: 'The Plus 1 list' },
  { href: '/#wire', label: 'The Wire' },
  { href: '/#model', label: 'How the model works' },
]

export function SiteFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="mt-20 bg-ink text-paper">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.15fr_0.65fr_1fr]">
          <div>
            <Logo tone="dark" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-paper/70">
              A matchday desk for the whole card: fixtures, live scores, a
              transparent goal model and a second angle on every game.
            </p>
            <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
              Read the game. Don&apos;t trust a guarantee.
            </p>
          </div>

          <nav aria-label="Footer">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/45">
              Explore
            </p>
            <ul className="mt-4 space-y-2.5">
              {FOOTER_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm font-medium text-paper/80 transition-colors hover:text-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/45">
              Data &amp; ratings
            </p>
            <p className="mt-4 text-sm leading-relaxed text-paper/70">
              Fixtures, tables, form and player output come from ESPN public
              data. Headlines are linked from Google News RSS. Team and player
              ratings are Parliabet&apos;s own unless stated.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-paper/50">
              Sofascore ratings are not connected to this deployment. We do not
              fill that gap with relabelled estimates.
            </p>
          </div>
        </div>

        <div
          id="responsible"
          className="mt-10 flex scroll-mt-28 flex-col gap-4 border-t border-paper/15 pt-6 lg:flex-row lg:items-start lg:justify-between"
        >
          <p className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-paper/50">
            © {year} Parliabet · Independent football analysis
          </p>
          <p className="max-w-3xl text-xs leading-relaxed text-paper/60">
            <span className="font-semibold text-paper/80">18+.</span> Betting
            involves risk. Parliabet publishes probabilities and editorial
            analysis, not guarantees or bookmaker odds. Sponsored placements
            are labelled and do not change the model. Use licensed operators,
            set limits and never stake more than you can afford to lose.
          </p>
        </div>
      </div>
    </footer>
  )
}
