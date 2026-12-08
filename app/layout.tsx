import type { Metadata } from 'next';
import './globals.css';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
export const metadata: Metadata = { title: 'Intelligence Terminal — Ambient Intelligence', description: 'An ambient intelligence observatory. Procedural neural systems, compute telemetry, and simulated global markets.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}><body>{children}</body></html>; }
