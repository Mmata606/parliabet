import Link from 'next/link'

export type MatchTab = {
  href: string
  label: string
}

export function MatchTabs({ tabs }: { tabs: MatchTab[] }) {
  if (!tabs.length) return null
  return (
    <nav
      aria-label="Match sections"
      className="no-scrollbar -mx-4 mt-5 flex gap-1 overflow-x-auto border-b border-ink/10 px-4 sm:mx-0 sm:px-0"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          prefetch={false}
          className="whitespace-nowrap border-b-2 border-transparent px-3.5 py-2.5 text-sm font-semibold text-ink/70 transition-colors hover:border-ink/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  )
}
