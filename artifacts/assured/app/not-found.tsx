'use client';

import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-6 text-center p-8">
      <ShieldCheck className="h-12 w-12 text-muted-foreground/30" />
      <div>
        <h1 className="text-2xl font-bold text-foreground">Page Not Found</h1>
        <p className="text-muted-foreground mt-2 font-mono text-sm">404 — This route does not exist</p>
      </div>
      <Link
        href="/dashboard"
        className="text-sm text-primary hover:underline font-medium"
      >
        ← Back to Readiness Cockpit
      </Link>
    </div>
  );
}
