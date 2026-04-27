
"use client"

import React, { useState } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { 
  Microscope, 
  Search, 
  Filter, 
  Loader2, 
  ClipboardCheck,
  FlaskConical,
  Beaker,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldAlert
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useFirebase, useCollection, useDoc, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp, query, orderBy, doc } from 'firebase/firestore';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';
import { UserRole } from '@/lib/constants';

export default function LaboratoryPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isResultDialogOpen, setIsResultDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resultDetails, setResultDetails] = useState('');

  const isRTL = language === 'fa';

  // Fetch profile to verify role
  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user?.uid]);
  const { data: userProfile, isLoading: isLoadingProfile } = useDoc(userProfileRef);

  const role = userProfile?.role as UserRole | undefined;

  // Authorization Guard: Check if specialized lookup doc exists before querying laboratory data
  const roleLookupRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid || !role || role === 'patient') return null;
    const roleCol = role === 'doctor' ? 'doctors' : `roles_${role.replace('-', '_')}`;
    return doc(firestore, roleCol, user.uid);
  }, [firestore, user?.uid, role]);

  const { data: roleLookup, isLoading: isRoleLookupLoading } = useDoc(roleLookupRef);
  const isAuthorized = role && role !== 'patient' && !!roleLookup;

  // Role-based guards for collection references
  const labRequestsRef = useMemoFirebase(() => {
    if (!firestore || !user || !isAuthorized) return null;
    const authorizedRoles = ['admin', 'doctor', 'nurse', 'lab-technician'];
    if (!authorizedRoles.includes(role as string)) return null;
    return collection(firestore, 'lab_test_requests');
  }, [firestore, user?.uid, isAuthorized, role]);

  const labResultsRef = useMemoFirebase(() => {
    if (!firestore || !user || !isAuthorized) return null;
    const authorizedRoles = ['admin', 'doctor', 'nurse', 'lab-technician'];
    if (!authorizedRoles.includes(role as string)) return null;
    return collection(firestore, 'lab_results');
  }, [firestore, user?.uid, isAuthorized, role]);

  const sortedRequestsQuery = useMemoFirebase(() => {
    if (!labRequestsRef) return null;
    return query(labRequestsRef, orderBy('requestedDate', 'desc'));
  }, [labRequestsRef]);

  const { data: requests, isLoading: isLoadingRequests } = useCollection(sortedRequestsQuery);

  const handleOpenProcess = (request: any) => {
    setSelectedRequest(request);
    setResultDetails('');
    setIsResultDialogOpen(true);
  };

  const handleSubmitResult = (e: React.FormEvent) => {
    e.preventDefault();
    if (!labResultsRef || !selectedRequest || !firestore) return;
    setIsSubmitting(true);

    const newResult = {
      labTestRequestId: selectedRequest.id,
      patientId: selectedRequest.patientId,
      patientName: selectedRequest.patientName || 'Unknown Patient',
      labTechnicianId: user?.uid,
      labTechnicianName: userProfile?.fullName || 'Staff Tech',
      resultDate: new Date().toISOString(),
      resultDetails: resultDetails,
      isReviewedByDoctor: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const requestDocRef = doc(firestore, 'lab_test_requests', selectedRequest.id);
    
    addDocumentNonBlocking(labResultsRef, newResult)
      .then(() => {
        updateDocumentNonBlocking(requestDocRef, { 
          status: 'Completed',
          updatedAt: serverTimestamp() 
        });
        
        setIsSubmitting(false);
        setIsResultDialogOpen(false);
        toast({
          title: t.resultRecorded,
          description: t.resultsUploaded,
        });
      });
  };

  const filteredRequests = (requests || []).filter(req => 
    req.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    req.testNames?.some((t: string) => t.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const pendingCount = (requests || []).filter(r => r.status === 'Pending').length;
  const completedCount = (requests || []).filter(r => r.status === 'Completed').length;

  if (isLoadingProfile || isRoleLookupLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthorized || !['admin', 'doctor', 'nurse', 'lab-technician'].includes(role as string)) {
    return (
      <DashboardShell user={{ name: userProfile?.fullName || user?.email?.split('@')[0] || "Staff", role: role || 'patient' }}>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <ShieldAlert className="h-12 w-12 text-destructive" />
          <h1 className="text-xl font-bold">{isRTL ? "عدم دسترسی" : "Access Denied"}</h1>
          <p className="text-muted-foreground text-center max-w-xs">
            {isRTL 
              ? "شما اجازه دسترسی به ماژول آزمایشگاه را ندارید یا مجوزهای شما در حال همگام‌سازی است." 
              : "You do not have permission to access the laboratory module or your permissions are synchronizing."}
          </p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell user={{ name: userProfile?.fullName || user?.email?.split('@')[0] || "Staff", role: role }}>
      <div className="flex flex-col gap-6">
        <div className={cn("flex flex-col gap-2 md:flex-row md:items-center md:justify-between", isRTL ? "md:flex-row-reverse" : "")}>
          <div className={isRTL ? "text-right" : ""}>
            <h1 className="text-3xl font-bold tracking-tight font-headline text-primary">{t.diagnosticsLab}</h1>
            <p className="text-muted-foreground">{t.processTestRequests}</p>
          </div>
          
          <div className="flex items-center gap-2">
            <Card className="bg-primary/5 border-primary/20 p-2 px-4 flex items-center gap-4">
              <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase font-bold text-muted-foreground">{t.pending}</span>
                <span className="text-lg font-bold text-primary">{pendingCount}</span>
              </div>
              <div className="h-8 w-px bg-primary/20" />
              <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase font-bold text-muted-foreground">{t.completed}</span>
                <span className="text-lg font-bold text-emerald-600">{completedCount}</span>
              </div>
            </Card>
          </div>
        </div>

        <div className={cn("flex flex-col gap-4 md:flex-row md:items-center", isRTL ? "md:flex-row-reverse" : "")}>
          <div className="relative flex-1">
            <Search className={cn("absolute top-2.5 h-4 w-4 text-muted-foreground", isRTL ? "right-2.5" : "left-2.5")} />
            <input 
              placeholder={t.searchByPatientOrTest} 
              className={cn("w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50", isRTL ? "pr-8 text-right" : "pl-8")} 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button variant="outline" size="sm" className="bg-card">
            <Filter className={cn("h-4 w-4", isRTL ? "ml-2" : "mr-2")} /> {t.allDepartments}
          </Button>
        </div>

        <Card className="border-none shadow-sm overflow-hidden">
          <CardHeader className={cn("bg-primary/5 pb-4", isRTL ? "text-right" : "")}>
            <CardTitle className={cn("text-lg font-headline flex items-center gap-2", isRTL ? "flex-row-reverse" : "")}>
              <FlaskConical className="h-5 w-5 text-primary" /> {t.testRequestQueue}
            </CardTitle>
            <CardDescription>{t.orderedTestsFeed}</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.requested}</TableHead>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.patient}</TableHead>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.testsRequested}</TableHead>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.requestedBy}</TableHead>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.status}</TableHead>
                  <TableHead className={isRTL ? "text-left" : "text-right"}>{t.actions}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingRequests ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                      <p className="mt-2 text-xs text-muted-foreground">{t.syncingAnalyzerData}</p>
                    </TableCell>
                  </TableRow>
                ) : filteredRequests.length > 0 ? (
                  filteredRequests.map((req) => (
                    <TableRow key={req.id} className="group hover:bg-muted/10 transition-colors">
                      <TableCell className={cn("text-muted-foreground", isRTL ? "text-right" : "")}>
                        <div className={cn("flex items-center gap-2", isRTL ? "flex-row-reverse" : "")}>
                          <Clock className="h-3 w-3" />
                          {req.requestedDate ? new Date(req.requestedDate).toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US') : 'N/A'}
                        </div>
                      </TableCell>
                      <TableCell className={isRTL ? "text-right" : ""}>
                        <span className="font-semibold text-foreground">{req.patientName || 'Anonymous'}</span>
                      </TableCell>
                      <TableCell className={isRTL ? "text-right" : ""}>
                        <div className={cn("flex flex-wrap gap-1", isRTL ? "justify-end" : "")}>
                          {req.testNames?.map((test: string, i: number) => (
                            <Badge key={i} variant="secondary" className="text-[10px] bg-primary/5 text-primary border-primary/10">
                              {test}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className={cn("text-xs", isRTL ? "text-right" : "")}>
                        {req.doctorName || 'Attending Physician'}
                      </TableCell>
                      <TableCell className={isRTL ? "text-right" : ""}>
                        <Badge 
                          className="rounded-full px-3 py-0 h-5"
                          variant={req.status === 'Pending' ? 'default' : 'secondary'}
                        >
                          {req.status === 'Pending' ? t.pending : t.completed}
                        </Badge>
                      </TableCell>
                      <TableCell className={isRTL ? "text-left" : "text-right"}>
                        {req.status === 'Pending' ? (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-primary hover:text-primary hover:bg-primary/10 font-bold text-xs"
                            onClick={() => handleOpenProcess(req)}
                          >
                            <Beaker className={cn("h-3 w-3", isRTL ? "ml-2" : "mr-2")} /> {t.process}
                          </Button>
                        ) : (
                          <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50">
                            <CheckCircle2 className={cn("h-3 w-3", isRTL ? "ml-1" : "mr-1")} /> {t.completed}
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center">
                      <div className="flex flex-col items-center justify-center text-muted-foreground gap-2">
                        <Microscope className="h-8 w-8 opacity-20" />
                        <p className="italic">{t.noDiagnosticRequestsFound}</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isResultDialogOpen} onOpenChange={setIsResultDialogOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <form onSubmit={handleSubmitResult}>
            <DialogHeader className={isRTL ? "text-right" : ""}>
              <DialogTitle className={cn("font-headline flex items-center gap-2", isRTL ? "flex-row-reverse" : "")}>
                <ClipboardCheck className="h-5 w-5 text-primary" /> {t.recordLabResults}
              </DialogTitle>
              <DialogDescription>
                {t.provideDetailedFindings}
              </DialogDescription>
            </DialogHeader>
            
            {selectedRequest && (
              <div className="grid gap-4 py-4">
                <div className={cn("bg-muted/30 p-3 rounded-lg flex items-center justify-between border", isRTL ? "flex-row-reverse" : "")}>
                  <div className={isRTL ? "text-right" : ""}>
                    <p className="text-[10px] font-bold uppercase text-muted-foreground">{t.patient}</p>
                    <p className="text-sm font-semibold">{selectedRequest.patientName}</p>
                  </div>
                  <div className={isRTL ? "text-left" : "text-right"}>
                    <p className="text-[10px] font-bold uppercase text-muted-foreground">{t.laboratory}</p>
                    <p className="text-sm font-semibold">{selectedRequest.testNames?.join(', ')}</p>
                  </div>
                </div>

                <div className={cn("space-y-2", isRTL ? "text-right" : "")}>
                  <Label htmlFor="results">{t.clinicalFindings}</Label>
                  <Textarea 
                    id="results" 
                    placeholder={t.resultsPlaceholder} 
                    className={cn("min-h-[150px]", isRTL ? "text-right" : "")}
                    required
                    value={resultDetails}
                    onChange={(e) => setResultDetails(e.target.value)}
                  />
                </div>

                <div className={cn("flex items-start gap-2 p-3 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-800 text-xs", isRTL ? "flex-row-reverse text-right" : "")}>
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>{t.labNotice}</p>
                </div>
              </div>
            )}

            <DialogFooter className={isRTL ? "flex-row-reverse" : ""}>
              <Button type="button" variant="outline" onClick={() => setIsResultDialogOpen(false)}>{t.cancel}</Button>
              <Button type="submit" disabled={isSubmitting || !resultDetails}>
                {isSubmitting ? (
                  <>
                    <Loader2 className={cn("h-4 w-4 animate-spin", isRTL ? "ml-2" : "mr-2")} />
                    {t.uploading}
                  </>
                ) : (
                  t.submitFinalReport
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
