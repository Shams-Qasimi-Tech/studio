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
  Microscope,
  FlaskConical,
  Clock,
  CheckCircle2,
  FileText,
  AlertCircle
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useFirebase, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';

export default function MyLabResultsPage() {
  const { firestore, user } = useFirebase();
  const { t, language } = useLanguage();
  const isRTL = language === 'fa';

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user?.uid]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  // Fetch only this patient's lab test requests
  const labRequestsQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return query(
      collection(firestore, 'lab_test_requests'),
      where('patientId', '==', user.uid)
    );
  }, [firestore, user?.uid]);

  const { data: rawRequests, isLoading } = useCollection(labRequestsQuery);

  const requests = useMemo(() => {
    if (!rawRequests) return [];
    return [...rawRequests].sort((a, b) => 
      new Date(b.requestedDate || 0).getTime() - new Date(a.requestedDate || 0).getTime()
    );
  }, [rawRequests]);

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
          <h1 className="text-3xl font-bold tracking-tight font-headline text-primary">{t.myLabResults}</h1>
          <p className="text-muted-foreground">{isRTL ? "نتایج آزمایش‌های تشخیصی شما" : "Track your diagnostic test results and clinical reports."}</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        ) : requests.length > 0 ? (
          <div className="grid gap-4">
            {requests.map((req) => (
              <Card key={req.id} className="overflow-hidden">
                <div className={cn("p-4 border-b flex items-center justify-between", isRTL ? "flex-row-reverse bg-primary/5" : "bg-primary/5")}>
                  <div className={cn("flex items-center gap-3", isRTL ? "flex-row-reverse" : "")}>
                    <div className="p-2 bg-primary/10 rounded-lg text-primary">
                      <FlaskConical className="h-5 w-5" />
                    </div>
                    <div className={isRTL ? "text-right" : ""}>
                      <p className="font-bold text-sm">{req.testNames?.join(', ')}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {isRTL ? "درخواست شده در: " : "Requested on: "}
                        {new Date(req.requestedDate).toLocaleDateString(isRTL ? 'fa-IR' : 'en-US')}
                      </p>
                    </div>
                  </div>
                  <Badge variant={req.status === 'Completed' ? 'default' : 'secondary'} className="h-6">
                    {req.status === 'Completed' ? (
                      <CheckCircle2 className={cn(isRTL ? "ml-1" : "mr-1", "h-3 w-3")} />
                    ) : (
                      <Clock className={cn(isRTL ? "ml-1" : "mr-1", "h-3 w-3")} />
                    )}
                    {t[req.status?.toLowerCase() as keyof typeof t] || req.status}
                  </Badge>
                </div>
                <CardContent className={cn("p-4", isRTL ? "text-right" : "")}>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      {isRTL ? "پزشک درخواست‌کننده: " : "Ordered by: "}
                      <span className="font-medium text-foreground">{req.doctorName || "Staff Physician"}</span>
                    </p>
                    {req.status === 'Completed' && (
                      <Button variant="outline" size="sm" className="h-8 text-[10px] font-bold">
                        <FileText className={cn(isRTL ? "ml-1" : "mr-1", "h-3 w-3")} />
                        {t.viewReport}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground border-2 border-dashed rounded-3xl">
            <Microscope className="h-16 w-16 opacity-10 mb-4" />
            <p className="text-lg font-medium">{t.noLabResultsFound}</p>
          </div>
        )}

        <div className={cn("p-4 rounded-2xl bg-yellow-50 border border-yellow-100 flex items-start gap-3", isRTL ? "flex-row-reverse text-right" : "")}>
          <AlertCircle className="h-5 w-5 text-yellow-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-yellow-800">{isRTL ? "اطلاعیه آزمایشگاه" : "Laboratory Notice"}</p>
            <p className="text-xs text-yellow-700 leading-relaxed">
              {isRTL 
                ? "نتایج آزمایش معمولاً ۲۴ تا ۴۸ ساعت پس از نمونه‌برداری آماده می‌شوند. در صورت فوریت، با بخش مربوطه تماس بگیرید."
                : "Lab results are typically ready within 24-48 hours after sample collection. For urgent inquiries, please contact the laboratory department."}
            </p>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}