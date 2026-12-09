import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'BizPilot | Project Meca', description: 'Simple tools. Smarter businesses.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
