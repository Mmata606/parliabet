export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading the match board…</span>

      <div className="border-b border-border py-8 sm:py-10">
        <div className="h-3 w-24 animate-pulse rounded bg-secondary" />
        <div className="mt-4 h-8 w-full max-w-xl animate-pulse rounded bg-secondary" />
        <div className="mt-3 h-4 w-full max-w-2xl animate-pulse rounded bg-secondary" />
        <div className="mt-3 h-4 w-2/3 max-w-xl animate-pulse rounded bg-secondary" />

        <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
          {[0, 1, 2, 3].map((cell) => (
            <div key={cell} className="bg-card px-4 py-3">
              <div className="h-2.5 w-16 animate-pulse rounded bg-secondary" />
              <div className="mt-2 h-6 w-12 animate-pulse rounded bg-secondary" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-6">
        {[0, 1].map((group) => (
          <div key={group}>
            <div className="mb-3 h-3 w-32 animate-pulse rounded bg-secondary" />
            <div className="panel overflow-hidden rounded-lg">
              {[0, 1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="flex items-center justify-between gap-4 border-b border-border/70 px-4 py-4 last:border-b-0"
                >
                  <div className="flex flex-1 items-center gap-3">
                    <div className="h-3 w-10 animate-pulse rounded bg-secondary" />
                    <div className="h-4 w-48 max-w-full animate-pulse rounded bg-secondary" />
                  </div>
                  <div className="hidden w-40 sm:block">
                    <div className="h-1.5 w-full animate-pulse rounded bg-secondary" />
                    <div className="mt-2 h-3 w-full animate-pulse rounded bg-secondary" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </main>
  )
}
