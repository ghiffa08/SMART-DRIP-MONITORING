import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: 'Smart Drip Monitor - LoRa IoT System',
  description: 'Real-time monitoring system for Smart Drip irrigation using LoRa technology',
  keywords: 'IoT, LoRa, Smart Drip, Irrigation, Monitoring, MQTT',
  authors: [{ name: 'Smart Drip Team' }],
  manifest: '/manifest.json',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  icons: {
    icon: '/favicon.ico',
    apple: '/favicon.ico',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Smart Drip Monitor',
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    title: 'Smart Drip Monitor',
    description: 'Real-time monitoring system for Smart Drip irrigation using LoRa technology',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Smart Drip Monitor',
    description: 'Real-time monitoring system for Smart Drip irrigation using LoRa technology',
  },
};

export const viewport: Viewport = {
  themeColor: '#0ea5e9',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
