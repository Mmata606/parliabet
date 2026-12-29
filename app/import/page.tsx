import type { Metadata } from 'next'
import Link from 'next/link'
import { DemoSeedPanel } from '@/components/import/demo-seed-panel'
import { ImportPanel } from '@/components/import/import-panel'
import { getSessionUser } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Import results',
  description: 'Administrator-only CSV import for Parliabet match results.',
}

export default async function ImportPage() {
  const user = await getSessionUser()

  if (!user) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10">
        <p className="font-mono text-xs tracking-[0.2em] text-home uppercase">Admin</p>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">Import results</h1>
        <div className="panel rounded-lg p-5">
          <p className="text-sm leading-relaxed text-muted-foreground">
            CSV import is restricted to administrators. Sign in first, then come back to this page.
          </p>
          <Link
            href="/sign-in?next=/import"
            className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 font-mono text-xs font-semibold tracking-widest text-primary-foreground uppercase transition-opacity hover:opacity-90"
          >
            Sign in
          </Link>
        </div>
      </main>
    )
  }

  if (user.role !== 'admin') {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10">
        <p className="font-mono text-xs tracking-[0.2em] text-home uppercase">Admin</p>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">Import results</h1>
        <div className="panel rounded-lg p-5">
          <p role="alert" className="text-sm leading-relaxed text-muted-foreground">
            Your account does not have administrator access. Only administrators can import result
            files.
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10">
      <div>
        <p className="font-mono text-xs tracking-[0.2em] text-home uppercase">Admin</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-balance">Import results</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Upload a CSV of finished fixtures. Every row is validated before anything is saved:
          missing teams, non-numeric scores, same-team fixtures and duplicates (in the file or
          already in the database) reject the whole import with line-level errors.
        </p>
      </div>

      <ImportPanel />
      <DemoSeedPanel />
    </main>
  )
}
