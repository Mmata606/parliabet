'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

type NavLinksProps = {
  isAdmin: boolean
  className?: string
}

export function NavLinks({ isAdmin, className }: NavLinksProps) {
  const pathname = usePathname()
  const links = [
    { href: '/', label: 'Board', match: (path: string) => path === '/' || path.startsWith('/match/') },
    ...(isAdmin
      ? [{ href: '/import', label: 'Import', match: (path: string) => path.startsWith('/import') }]
      : []),
    { href: '/method', label: 'Method', match: (path: string) => path.startsWith('/method') },
  ]

  return (
    <nav aria-label="Primary" className={cn('flex items-center gap-1', className)}>
      {links.map((link) => {
        const active = link.match(pathname)
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'rounded-md px-3 py-1.5 font-mono text-xs tracking-widest uppercase transition-colors',
              active
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
            )}
          >
            {link.label}
          </Link>
        )
      })}
    </nav>
  )
}
