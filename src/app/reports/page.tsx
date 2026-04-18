
"use client"

import React from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { BarChart } from 'lucide-react';

export default function ReportsPage() {
  return (
    <DashboardShell user={{ name: "Administrator", role: "admin" }}>
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="p-4 bg-primary/10 rounded-full">
          <BarChart className="h-12 w-12 text-primary" />
        </div>
        <h1 className="text-3xl font-bold font-headline">Analytical Reports</h1>
        <p className="text-muted-foreground">Performance and operational analytics coming soon.</p>
      </div>
    </DashboardShell>
  );
}
