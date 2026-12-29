import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import '@/index.css'
import '@/care.css'

export const metadata: Metadata = {
  title: {
    default: 'Luanna — Viaja a tu próxima competencia',
    template: '%s | Luanna',
  },
  description:
    'Encuentra carreras, triatlones, travesías y HYROX, con hoteles cerca de la partida y vuelos a esa ciudad.',
  icons: { icon: [{ url: '/favicon.ico', sizes: '16x16 32x32 48x48' }, { url: '/favicon.svg', type: 'image/svg+xml' }], apple: '/apple-touch-icon.png' },
}

export const viewport: Viewport = {
  themeColor: '#f6f0e7',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}
