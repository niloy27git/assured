import type { Metadata } from 'next';
import { Providers } from './providers';
import { Sidebar } from './sidebar';
import './globals.css';

export const metadata: Metadata = {
  title: 'Compliance Lite — Audit Ready',
  description: 'NQF Compliance Management for Australian ECEC Services',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <div className="flex h-[100dvh] w-full bg-background overflow-hidden text-foreground">
            <Sidebar />
            <div className="flex-1 overflow-auto bg-background/50">
              {children}
            </div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
