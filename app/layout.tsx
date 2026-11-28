import './globals.css';
import type { Metadata } from 'next';
import Hud from '@/components/Hud';
import { Analytics } from '@vercel/analytics/next';
import SyncAgent from '@/components/SyncAgent';

export const metadata: Metadata = {
  title: 'CCDV-P Quest · CVN 79 Shipyard Command',
  description: 'Deep, game-based preparation for the Claude Certified Developer – Professional exam.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Hud />
        <main className="shell">{children}</main>
        <Analytics />
        <SyncAgent />
      </body>
    </html>
  );
}
