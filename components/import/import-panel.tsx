'use client'

import Link from 'next/link'
import { useActionState, useRef, useState } from 'react'
import { importAction } from '@/app/actions/import'
import type { ImportState } from '@/lib/import'

const initialState: ImportState = { status: 'idle' }

const inputClass =
  'w-full rounded-md border border-input bg-muted px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40'

export function ImportPanel() {
  const [state, formAction, pending] = useActionState<ImportState, FormData>(
    importAction,
    initialState,
  )
  const [csv, setCsv] = useState('')
  const [league, setLeague] = useState('')
  const [fileLabel, setFileLabel] = useState<string | null>(null)
  const [sampleError, setSampleError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function handleFile(file: File | undefined) {
    setSampleError(null)
    if (!file) {
      setFileLabel(null)
      return
    }
    if (file.size > 512 * 1024) {
      setSampleError('That file is larger than 512 KB. Split it into smaller files.')
      return
    }
    setCsv(await file.text())
    setFileLabel(file.name)
  }

  async function loadSample() {
    setSampleError(null)
    try {
      const response = await fetch('/sample-results.csv', { cache: 'no-store' })
      if (!response.ok) throw new Error('Sample file unavailable')
      setCsv(await response.text())
      setFileLabel('sample-results.csv')
    } catch {
      setSampleError('Could not load the sample file. Paste CSV rows instead.')
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <form action={formAction} className="panel flex flex-col gap-4 rounded-lg p-5">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="league"
            className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
          >
            League or competition
          </label>
          <input
            id="league"
            name="league"
            type="text"
            required
            maxLength={60}
            placeholder="Premier League 2025/26"
            value={league}
            onChange={(event) => setLeague(event.target.value)}
            className={inputClass}
          />
          <p className="text-xs text-muted-foreground">
            Fixtures are deduplicated per league: same home team, away team and match day (SAST).
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="csv"
              className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
            >
              CSV rows
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                id="csv-file"
                type="file"
                accept=".csv,text/csv,text/plain"
                className="sr-only"
                onChange={(event) => {
                  void handleFile(event.target.files?.[0])
                  event.target.value = ''
                }}
              />
              <label
                htmlFor="csv-file"
                className="cursor-pointer rounded-md border border-border px-2.5 py-1 font-mono text-[11px] tracking-wider text-foreground uppercase transition-colors hover:bg-secondary"
              >
                Choose file
              </label>
              <button
                type="button"
                onClick={() => void loadSample()}
                className="rounded-md border border-border px-2.5 py-1 font-mono text-[11px] tracking-wider text-muted-foreground uppercase transition-colors hover:bg-secondary hover:text-foreground"
              >
                Load sample
              </button>
            </div>
          </div>
          {fileLabel && (
            <p className="font-mono text-[11px] text-muted-foreground">Loaded: {fileLabel}</p>
          )}
          <textarea
            id="csv"
            name="csv"
            rows={10}
            spellCheck={false}
            value={csv}
            onChange={(event) => setCsv(event.target.value)}
            placeholder={'Date,HomeTeam,AwayTeam,FTHG,FTAG\n2025-08-16,Northgate FC,Harbour Rovers,2,1'}
            className="w-full resize-y rounded-md border border-input bg-muted px-3 py-2 font-mono text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Required columns: <span className="font-mono text-foreground/80">Date</span>,{' '}
            <span className="font-mono text-foreground/80">HomeTeam</span>,{' '}
            <span className="font-mono text-foreground/80">AwayTeam</span>,{' '}
            <span className="font-mono text-foreground/80">FTHG</span>,{' '}
            <span className="font-mono text-foreground/80">FTAG</span>. Optional:{' '}
            <span className="font-mono text-foreground/80">HomeOdds</span>,{' '}
            <span className="font-mono text-foreground/80">DrawOdds</span>,{' '}
            <span className="font-mono text-foreground/80">AwayOdds</span> (or B365H / B365D / B365A).
            Dates accept YYYY-MM-DD or DD/MM/YYYY. Rows are stored with a 15:00 SAST kickoff.
          </p>
        </div>

        {sampleError && (
          <p role="alert" className="rounded-md border border-warn/40 bg-warn/10 px-3 py-2 text-sm text-warn">
            {sampleError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 font-mono text-xs font-semibold tracking-widest text-primary-foreground uppercase transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? 'Validating…' : 'Validate & import'}
          </button>
          <p className="text-xs text-muted-foreground">
            Importing is all-or-nothing: one bad row rejects the whole file.
          </p>
        </div>

        {state.status === 'error' && (
          <div
            role="alert"
            className="rounded-md border border-warn/40 bg-warn/10 p-4 text-sm text-warn"
          >
            <p className="font-medium">{state.message}</p>
            {state.headerErrors && state.headerErrors.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {state.headerErrors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            )}
            {state.rowErrors && state.rowErrors.length > 0 && (
              <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto pl-0 font-mono text-xs">
                {state.rowErrors.slice(0, 100).map((error) => (
                  <li key={`${error.line}-${error.message}`} className="flex gap-2">
                    <span className="shrink-0 text-warn/80">line {error.line}</span>
                    <span>{error.message}</span>
                  </li>
                ))}
              </ul>
            )}
            {state.rowErrors && state.rowErrors.length > 100 && (
              <p className="mt-2 text-xs">
                Showing the first 100 of {state.rowErrors.length} rejected rows.
              </p>
            )}
          </div>
        )}

        {state.status === 'success' && (
          <div
            role="status"
            className="rounded-md border border-home/40 bg-home/10 p-4 text-sm text-foreground"
          >
            <p>
              Imported <span className="font-mono text-home">{state.imported}</span> fixture
              {state.imported === 1 ? '' : 's'} into{' '}
              <span className="font-medium">{state.league}</span>
              {state.newLeague ? ' (new league)' : ''}. Created {state.teamsCreated} new team
              {state.teamsCreated === 1 ? '' : 's'}.
            </p>
            <Link
              href="/"
              className="mt-2 inline-block font-mono text-xs tracking-wider text-home uppercase underline-offset-4 hover:underline"
            >
              View the updated board
            </Link>
          </div>
        )}
      </form>
    </div>
  )
}
