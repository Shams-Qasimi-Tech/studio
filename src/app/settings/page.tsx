
"use client"

import React from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { Settings } from 'lucide-react';

export default function SettingsPage() {
  return (
    <DashboardShell user={{ name: "Administrator", role: "admin" }}>
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="p-4 bg-primary/10 rounded-full">
          <Settings className="h-12 w-12 text-primary" />
        </div>
        <h1 className="text-3xl font-bold font-headline">System Settings</h1>
        <p className="text-muted-foreground">Configure your HealthSphere experience here soon.</p>
      </div>
    </DashboardShell>
  );
}
