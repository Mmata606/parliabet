'use client'

import { useEffect } from 'react'

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.log('[v0] Route error:', error.message)
  }, [error])

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16">
      <p className="font-mono text-xs tracking-[0.2em] text-warn uppercase">Error</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">The board could not be loaded</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Something went wrong while reading fixtures or replaying results. Try again; if it keeps
        failing, the database connection may be unavailable.
      </p>
      {error.digest && (
        <p className="mt-2 font-mono text-xs text-muted-foreground">Reference: {error.digest}</p>
      )}
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex h-9 w-fit items-center justify-center rounded-md bg-primary px-4 font-mono text-xs font-semibold tracking-widest text-primary-foreground uppercase transition-opacity hover:opacity-90"
      >
        Try again
      </button>
    </main>
  )
}
