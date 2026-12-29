import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const globalForDb = globalThis as unknown as { parliabetPool?: Pool }

function connectionString(): string | undefined {
  const raw = process.env.DATABASE_URL
  if (!raw) return undefined
  const url = new URL(raw)
  // pg's next major release changes sslmode semantics; request the current libpq
  // behaviour explicitly so TLS verification stays the same without a warning.
  if (url.searchParams.has('sslmode') && !url.searchParams.has('uselibpqcompat')) {
    url.searchParams.set('uselibpqcompat', 'true')
  }
  return url.toString()
}

export const pool =
  globalForDb.parliabetPool ?? new Pool({ connectionString: connectionString() })

if (process.env.NODE_ENV !== 'production') globalForDb.parliabetPool = pool

export const db = drizzle(pool, { schema })
