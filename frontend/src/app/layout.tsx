import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import AntdRegistry from './lib/AntdRegistry'
import AntdProviders from './lib/AntdProviders'
import { LoggingProvider } from '@/components/LoggingProvider'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Robot Fleet Dashboard',
  description: 'Real-time robot fleet management and monitoring dashboard',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <AntdRegistry>
          <AntdProviders>
            <LoggingProvider>{children}</LoggingProvider>
          </AntdProviders>
        </AntdRegistry>
      </body>
    </html>
  )
}
