"use client"

import React, { useMemo } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from '@/components/ui/card';
import { 
  Loader2, 
  ClipboardList,
  Calendar,
  Stethoscope,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { useFirebase, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';
import { AIExplainerTool } from '@/components/ai-explainer-tool';

export default function MyMedicalHistoryPage() {
  const { firestore, user } = useFirebase();
  const { t, language } = useLanguage();
  const isRTL = language === 'fa';

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user?.uid]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  // Fetch only this patient's medical records
  const emrsQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return query(
      collection(firestore, 'emrs'),
      where('patientId', '==', user.uid)
    );
  }, [firestore, user?.uid]);

  const { data: rawEmrs, isLoading } = useCollection(emrsQuery);

  const emrs = useMemo(() => {
    if (!rawEmrs) return [];
    return [...rawEmrs].sort((a, b) => 
      new Date(b.visitDate || 0).getTime() - new Date(a.visitDate || 0).getTime()
    );
  }, [rawEmrs]);

  if (isProfileLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <DashboardShell user={{ name: userProfile?.fullName || "Patient", role: 'patient' }}>
      <div className="flex flex-col gap-6">
        <div className={isRTL ? "text-right" : ""}>
          <h1 className="text-3xl font-bold tracking-tight font-headline text-primary">{t.medicalHistory}</h1>
          <p className="text-muted-foreground">{isRTL ? "تاریخچه کامل ویزیت‌ها و تشخیص‌های شما" : "A complete record of your hospital visits and clinical diagnoses."}</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        ) : emrs.length > 0 ? (
          <div className="grid gap-4">
            {emrs.map((record) => (
              <Card key={record.id} className="overflow-hidden hover:shadow-md transition-shadow">
                <CardHeader className={cn("bg-primary/5 pb-4", isRTL ? "flex-row-reverse" : "flex-row items-center justify-between")}>
                  <div className={cn("flex flex-col", isRTL ? "items-end" : "")}>
                    <CardTitle className="text-lg font-headline text-primary">
                      {record.diagnosis?.join(', ') || (isRTL ? "ویزیت عمومی" : "General Checkup")}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(record.visitDate).toLocaleDateString(isRTL ? 'fa-IR' : 'en-US')}
                    </CardDescription>
                  </div>
                  <div className={cn("flex items-center gap-2", isRTL ? "flex-row-reverse" : "")}>
                    <Badge variant="outline" className="bg-background">
                      <Stethoscope className={cn(isRTL ? "ml-1" : "mr-1", "h-3 w-3")} />
                      {record.doctorName || "Staff Physician"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className={cn("pt-4 space-y-4", isRTL ? "text-right" : "")}>
                  <div>
                    <Label className="text-[10px] font-bold uppercase text-muted-foreground">{isRTL ? "یادداشت‌های پزشک" : "Clinical Notes"}</Label>
                    <p className="text-sm leading-relaxed mt-1 text-foreground italic">
                      {record.notes}
                    </p>
                  </div>
                  
                  {record.symptoms && record.symptoms.length > 0 && (
                    <div>
                      <Label className="text-[10px] font-bold uppercase text-muted-foreground">{isRTL ? "علائم گزارش شده" : "Symptoms"}</Label>
                      <div className={cn("flex flex-wrap gap-2 mt-1", isRTL ? "justify-end" : "")}>
                        {record.symptoms.map((s: string, i: number) => (
                          <Badge key={i} variant="secondary" className="bg-muted text-[10px]">
                            {s}
                            <AIExplainerTool term={s} inline />
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground border-2 border-dashed rounded-3xl">
            <ClipboardList className="h-16 w-16 opacity-10 mb-4" />
            <p className="text-lg font-medium">{t.noRecordsFound}</p>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
