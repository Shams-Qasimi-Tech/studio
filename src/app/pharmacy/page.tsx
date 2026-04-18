
"use client"

import React from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { Pill } from 'lucide-react';

export default function PharmacyPage() {
  return (
    <DashboardShell user={{ name: "Pharmacist", role: "pharmacist" }}>
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="p-4 bg-primary/10 rounded-full">
          <Pill className="h-12 w-12 text-primary" />
        </div>
        <h1 className="text-3xl font-bold font-headline">Pharmacy Management</h1>
        <p className="text-muted-foreground">Inventory and prescription tracking module is coming soon.</p>
      </div>
    </DashboardShell>
  );
}
