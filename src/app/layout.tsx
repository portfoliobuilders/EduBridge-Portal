import localFont from 'next/font/local'
import { Poppins } from 'next/font/google'
import './globals.css'
import { Toaster } from '@/components/ui/sonner'
import { OfflineBanner } from '@/components/OfflineBanner'
import type { Metadata, Viewport } from 'next'

export const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-poppins',
  display: 'swap',
})

export const clashGrotesk = localFont({
  src: [
    {
      path: '../../public/fonts/ClashGrotesk-Medium.woff2',
      weight: '500',
      style: 'normal',
    },
    {
      path: '../../public/fonts/ClashGrotesk-Semibold.woff2',
      weight: '600',
      style: 'normal',
    },
  ],
  variable: '--font-clash',
  display: 'swap',
})

export const viewport: Viewport = {
  themeColor: '#00A57E',
  width: 'device-width',
  initialScale: 1,
  // No maximumScale: blocking pinch-zoom fails WCAG 1.4.4. Inputs are 16px on mobile,
  // so iOS will not auto-zoom on focus anyway.
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  title: {
    default: 'EduBridge Portal',
    template: '%s · EduBridge Portal',
  },
  description: 'Admissions, billing & team portal for EduBridge Education, Dubai, UAE',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'EduBridge',
  },
  other: {
    'apple-mobile-web-app-title': 'EduBridge',
    'apple-mobile-web-app-capable': 'yes',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${poppins.variable} ${clashGrotesk.variable}`}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased selection:bg-primary/20 selection:text-primary">
        <OfflineBanner />
        {children}
        <Toaster
          position="top-right"
          richColors
          toastOptions={{
            style: {
              borderRadius: '14px',
            },
          }}
        />
      </body>
    </html>
  )
}
