'use client'

import { useActionState } from 'react'
import { seedDemoAction, type DemoSeedState } from '@/app/actions/import'

const initialState: DemoSeedState = { status: 'idle' }

export function DemoSeedPanel() {
  const [state, formAction, pending] = useActionState<DemoSeedState, FormData>(
    seedDemoAction,
    initialState,
  )

  return (
    <form action={formAction} className="panel flex flex-col gap-3 rounded-lg p-5">
      <div>
        <h2 className="text-sm font-semibold">DEMO dataset</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Loads 70 played and 10 upcoming synthetic fixtures for ten fictional clubs, flagged as
          DEMO everywhere on the board. Use it to explore the indicators before importing real
          results.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 items-center justify-center rounded-md border border-border px-4 font-mono text-xs tracking-widest text-foreground uppercase transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? 'Loading…' : 'Load DEMO dataset'}
        </button>
        {state.status === 'success' && (
          <p role="status" className="text-sm text-home">
            {state.message}
          </p>
        )}
        {state.status === 'error' && (
          <p role="alert" className="text-sm text-warn">
            {state.message}
          </p>
        )}
      </div>
    </form>
  )
}
