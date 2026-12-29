import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16">
      <p className="font-mono text-xs tracking-[0.2em] text-home uppercase">404</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">Fixture not found</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        That match is not on the board. It may have been part of an import that was rejected, or the
        link is out of date.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-9 w-fit items-center justify-center rounded-md bg-primary px-4 font-mono text-xs font-semibold tracking-widest text-primary-foreground uppercase transition-opacity hover:opacity-90"
      >
        Back to the board
      </Link>
    </main>
  )
}
