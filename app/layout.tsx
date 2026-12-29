import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Archivo, DM_Mono } from 'next/font/google'
import './globals.css'

const archivo = Archivo({
  subsets: ['latin'],
  variable: '--font-archivo',
  display: 'swap',
})

const dmMono = DM_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-dm-mono',
  display: 'swap',
})

const title = 'PARLIABET — Football predictions, scores & matchday reads'
const description =
  'Model-led predictions for every major football fixture: straight win, draw no bet, goals, BTTS, correct score and a Plus 1 pick. Live scores, form and insider headlines in one matchday desk.'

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
  colorScheme: 'light',
  themeColor: '#06130a',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className="bg-background">
      <body
        className={`${archivo.variable} ${dmMono.variable} min-h-screen bg-background font-sans text-foreground antialiased`}
      >
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
