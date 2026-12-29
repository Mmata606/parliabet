import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { JetBrains_Mono, Space_Grotesk } from 'next/font/google'
import { SiteHeader } from '@/components/site-header'
import './globals.css'

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
})

const title = 'PARLIABET — Football match model terminal'
const description =
  'Elo, goal strength and Poisson probabilities for every fixture on the board. Import results, inspect the indicators behind each call, and see kickoff times in SAST.'

export const metadata: Metadata = {
  title: {
    default: title,
    template: '%s | PARLIABET',
  },
  description,
  applicationName: 'PARLIABET',
  generator: 'PARLIABET',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/parliabet-icon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/parliabet-icon.svg',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    title: 'PARLIABET',
    statusBarStyle: 'black-translucent',
  },
  openGraph: {
    title,
    description,
    type: 'website',
    siteName: 'PARLIABET',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#060a12',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background">
      <body
        className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} min-h-screen bg-background font-sans text-foreground antialiased`}
      >
        <SiteHeader />
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
