
"use client"

import React from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { Microscope } from 'lucide-react';

export default function LaboratoryPage() {
  return (
    <DashboardShell user={{ name: "Lab Tech", role: "lab-technician" }}>
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="p-4 bg-primary/10 rounded-full">
          <Microscope className="h-12 w-12 text-primary" />
        </div>
        <h1 className="text-3xl font-bold font-headline">Laboratory Results</h1>
        <p className="text-muted-foreground">Diagnostic reports and test tracking coming soon.</p>
      </div>
    </DashboardShell>
  );
}
