
"use client"

import React from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { Bed } from 'lucide-react';

export default function AdmissionsPage() {
  return (
    <DashboardShell user={{ name: "Staff User", role: "nurse" }}>
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="p-4 bg-primary/10 rounded-full">
          <Bed className="h-12 w-12 text-primary" />
        </div>
        <h1 className="text-3xl font-bold font-headline">Patient Admissions</h1>
        <p className="text-muted-foreground">The IPD Admissions module is coming soon.</p>
      </div>
    </DashboardShell>
  );
}
