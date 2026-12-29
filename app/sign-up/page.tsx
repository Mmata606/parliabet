import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { getSessionUser } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Create account',
  description: 'Create a Parliabet desk account.',
}

function safeNext(value: string | string[] | undefined): string {
  const next = Array.isArray(value) ? value[0] : value
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/'
}

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  const params = await searchParams
  const next = safeNext(params.next)
  const user = await getSessionUser()
  if (user) redirect(next)

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-14">
      <p className="font-mono text-xs tracking-[0.2em] text-home uppercase">Access</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-balance">
        Open a desk account
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        The first account created on a fresh database becomes the administrator and can import CSV
        result files. Later accounts are members.
      </p>

      <div className="panel mt-6 rounded-lg p-5">
        <AuthForm mode="sign-up" next={next} />
      </div>
    </main>
  )
}
