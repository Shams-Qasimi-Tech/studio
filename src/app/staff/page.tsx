
"use client"

import React from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { ShieldCheck } from 'lucide-react';

export default function StaffPage() {
  return (
    <DashboardShell user={{ name: "Administrator", role: "admin" }}>
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="p-4 bg-primary/10 rounded-full">
          <ShieldCheck className="h-12 w-12 text-primary" />
        </div>
        <h1 className="text-3xl font-bold font-headline">Staff Administration</h1>
        <p className="text-muted-foreground">User roles and staff management module coming soon.</p>
      </div>
    </DashboardShell>
  );
}
