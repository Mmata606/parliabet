import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/utils'

export function Logo({
  tone = 'light',
  href = '/',
  prefetch,
}: {
  tone?: 'light' | 'dark'
  href?: string
  prefetch?: boolean
}) {
  const wordmark = (
    <Image
      src="/parliabet-logo.svg"
      alt=""
      width={1200}
      height={360}
      draggable={false}
      className={cn(
        'h-10 w-auto sm:h-11',
        // The supplied lockup keeps ~16% trailing whitespace in its viewBox;
        // pull it in on the header plate so the chip sits visually centred.
        tone === 'light' && '-mr-4',
      )}
    />
  )

  return (
    <Link
      href={href}
      prefetch={prefetch}
      aria-label="PARLIABET home"
      className="group inline-flex shrink-0 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      {tone === 'dark' ? (
        wordmark
      ) : (
        <span className="inline-flex items-center rounded-xl bg-ink py-1.5 pl-2.5 pr-0.5">
          {wordmark}
        </span>
      )}
    </Link>
  )
}
