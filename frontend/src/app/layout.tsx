
// app/layout.tsx
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import AuthProvider from '@/components/providers/AuthProvider' // client component

// Recommended: next/font/google – automatic preloading + no layout shifts
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap', // ensures text is visible while font loads
})

// If you switch to local files later:
// import localFont from 'next/font/local'
// const inter = localFont({
//   src: [
//     { path: './fonts/Inter-Regular.woff2', weight: '400', style: 'normal' },
//     { path: './fonts/Inter-Medium.woff2', weight: '500', style: 'normal' },
//     { path: './fonts/Inter-SemiBold.woff2', weight: '600', style: 'normal' },
//   ],
//   variable: '--font-inter',
//   display: 'swap',
// })

export const metadata: Metadata = {
  title: {
    default: 'Retail Vision AI - Smart Product Detection',
    template: '%s | Retail Vision AI',
  },
  description: 'AI-powered retail product detection and analysis platform',
  applicationName: 'Retail Vision AI',
  keywords: ['retail', 'computer vision', 'product detection', 'AI', 'analytics'],
  authors: [{ name: 'Retail Vision AI' }],
  creator: 'Retail Vision AI',
  publisher: 'Retail Vision AI',
  // Helpful for light/dark theme color on supported browsers
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0B0F' },
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    title: 'Retail Vision AI - Smart Product Detection',
    description: 'AI-powered retail product detection and analysis platform',
    siteName: 'Retail Vision AI',
    // Add your deployed URL + OG image when available
    url: 'https://your-domain.example',
    images: [
      {
        url: 'https://your-domain.example/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Retail Vision AI',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Retail Vision AI - Smart Product Detection',
    description: 'AI-powered retail product detection and analysis platform',
    creator: '@your_handle',
    images: ['https://your-domain.example/og-image.png'],
  },
  alternates: {
    canonical: 'https://your-domain.example',
    languages: {
      'en-US': 'https://your-domain.example',
      // add more locales as you roll out i18n
    },
  },
  category: 'technology',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

// Root layout: keep font variable on <html> so you can use it in CSS (e.g., body { font-family: var(--font-inter); })
export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      {/* suppressHydrationWarning helps when client auth changes initial content */}
      <body suppressHydrationWarning>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
