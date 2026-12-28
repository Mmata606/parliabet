import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PARLIABET',
    short_name: 'PARLIABET',
    description:
      'Model-led football predictions, live scores and matchday analysis. Play, analyse, win.',
    start_url: '/',
    display: 'standalone',
    background_color: '#06130a',
    theme_color: '#06130a',
    icons: [
      { src: '/parliabet-icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      {
        src: '/maskable-icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
