
"use client"

import React from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { Receipt } from 'lucide-react';

export default function BillingPage() {
  return (
    <DashboardShell user={{ name: "Accountant", role: "accountant" }}>
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="p-4 bg-primary/10 rounded-full">
          <Receipt className="h-12 w-12 text-primary" />
        </div>
        <h1 className="text-3xl font-bold font-headline">Billing & Invoices</h1>
        <p className="text-muted-foreground">Financial management and invoicing module coming soon.</p>
      </div>
    </DashboardShell>
  );
}
