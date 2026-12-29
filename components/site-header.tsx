import Link from 'next/link'
import { signOut } from '@/app/actions/auth'
import { NavLinks } from '@/components/nav-links'
import { getSessionUser } from '@/lib/auth'

function ProbabilityMark() {
  return (
    <span aria-hidden="true" className="flex h-6 w-6 shrink-0 flex-col justify-center gap-0.5">
      <span className="h-1.5 w-full rounded-[1px] bg-home" />
      <span className="h-1.5 w-3/4 rounded-[1px] bg-draw" />
      <span className="h-1.5 w-1/2 rounded-[1px] bg-away" />
    </span>
  )
}

export async function SiteHeader() {
  const user = await getSessionUser()
  const isAdmin = user?.role === 'admin'

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex items-center gap-2.5">
          <ProbabilityMark />
          <span className="flex flex-col leading-none">
            <span className="font-mono text-sm font-semibold tracking-[0.18em] text-foreground">
              PARLIABET
            </span>
            <span className="hidden text-[10px] tracking-wide text-muted-foreground sm:block">
              match model terminal
            </span>
          </span>
        </Link>

        <NavLinks isAdmin={isAdmin} className="hidden sm:flex" />

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden max-w-32 truncate text-xs text-muted-foreground md:inline">
                {user.name}
              </span>
              <form action={signOut}>
                <button
                  type="submit"
                  className="rounded-md border border-border px-3 py-1.5 font-mono text-xs tracking-wider text-foreground uppercase transition-colors hover:bg-secondary"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/sign-in"
              className="rounded-md bg-primary px-3 py-1.5 font-mono text-xs font-semibold tracking-wider text-primary-foreground uppercase transition-opacity hover:opacity-90"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>

      <NavLinks isAdmin={isAdmin} className="border-t border-border px-2 py-1.5 sm:hidden" />
    </header>
  )
}
