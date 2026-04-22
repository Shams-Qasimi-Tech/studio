
"use client"

import React from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { Receipt } from 'lucide-react';
import { useLanguage } from '@/components/language-context';
import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';

export default function BillingPage() {
  const { t, language } = useLanguage();
  const { firestore, user } = useFirebase();
  const isRTL = language === 'fa';

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userProfile } = useDoc(userProfileRef);

  return (
    <DashboardShell user={{ 
      name: userProfile?.fullName || (language === 'fa' ? t.accountant : "Accountant"), 
      role: userProfile?.role || "accountant" 
    }}>
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="p-6 bg-primary/10 rounded-full animate-pulse">
          <Receipt className="h-16 w-16 text-primary" />
        </div>
        <h1 className="text-3xl font-bold font-headline text-primary">{t.billingAndInvoices}</h1>
        <p className="text-muted-foreground text-center max-w-md px-4">{t.billingModuleComingSoon}</p>
      </div>
    </DashboardShell>
  );
}
