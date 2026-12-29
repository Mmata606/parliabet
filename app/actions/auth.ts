'use server'

import { count, eq, sql } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { createSession, destroySession, hashPassword, verifyPassword } from '@/lib/auth'
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'

export type AuthState = { error: string } | null

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === 'string' ? value : ''
  return next.startsWith('/') && !next.startsWith('//') ? next : '/'
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')

  if (!EMAIL_PATTERN.test(email) || password.length === 0) {
    return { error: 'Enter your email and password.' }
  }

  const [user] = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)

  const valid = user ? await verifyPassword(password, user.passwordHash) : false
  if (!user || !valid) {
    return { error: 'Incorrect email or password.' }
  }

  await createSession(user.id)
  redirect(safeNext(formData.get('next')))
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')

  if (name.length < 2 || name.length > 60) {
    return { error: 'Enter your name (2–60 characters).' }
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return { error: 'Enter a valid email address.' }
  }
  if (password.length < 8 || password.length > 200) {
    return { error: 'Use a password of at least 8 characters.' }
  }

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1)
  if (existing.length > 0) {
    return { error: 'Could not create an account with those details.' }
  }

  const passwordHash = await hashPassword(password)
  let userId: string

  try {
    userId = await db.transaction(async (tx) => {
      // Serialise sign-ups so exactly one account can claim the bootstrap admin role.
      await tx.execute(sql`SELECT pg_advisory_xact_lock(728391)`)
      const [row] = await tx.select({ total: count() }).from(users)
      const role = Number(row?.total ?? 0) === 0 ? 'admin' : 'member'
      const [created] = await tx
        .insert(users)
        .values({ name, email, passwordHash, role })
        .returning({ id: users.id })
      return created.id
    })
  } catch {
    return { error: 'Could not create an account with those details.' }
  }

  await createSession(userId)
  redirect(safeNext(formData.get('next')))
}

export async function signOut(): Promise<void> {
  await destroySession()
  redirect('/')
}
