'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth'
import { seedDemoData } from '@/lib/demo-seed'
import { importResultsCsv, type ImportState } from '@/lib/import'

export async function importAction(prev: ImportState, formData: FormData): Promise<ImportState> {
  return importResultsCsv(prev, formData)
}

export type DemoSeedState =
  | { status: 'idle' }
  | { status: 'error'; message: string }
  | { status: 'success'; message: string }

export async function seedDemoAction(_prev: DemoSeedState): Promise<DemoSeedState> {
  const admin = await requireAdmin()
  if (!admin) {
    return { status: 'error', message: 'Administrator access is required.' }
  }
  try {
    const result = await seedDemoData()
    revalidatePath('/', 'layout')
    return {
      status: 'success',
      message:
        result.inserted === 0
          ? `DEMO data already loaded (${result.skipped} fixtures already present).`
          : `Loaded ${result.inserted} DEMO fixtures into ${result.league}.`,
    }
  } catch (error) {
    console.log('[v0] DEMO seed failed:', error)
    return { status: 'error', message: 'Could not load the DEMO dataset. Try again.' }
  }
}
