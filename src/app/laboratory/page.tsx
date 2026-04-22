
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
  History,
  Plus,
  MoreVertical,
  CheckCircle2,
  Clock,
  AlertCircle
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useFirebase, useCollection, useDoc, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp, query, orderBy, doc } from 'firebase/firestore';

export default function LaboratoryPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isResultDialogOpen, setIsResultDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resultDetails, setResultDetails] = useState('');

  // Fetch profile to avoid premature fetch
  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userProfile } = useDoc(userProfileRef);

  // Firestore References - Guard with profile
  const labRequestsRef = useMemoFirebase(() => {
    if (!firestore || !user || !userProfile) return null;
    return collection(firestore, 'lab_test_requests');
  }, [firestore, user, userProfile]);

  const labResultsRef = useMemoFirebase(() => {
    if (!firestore || !user || !userProfile) return null;
    return collection(firestore, 'lab_results');
  }, [firestore, user, userProfile]);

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

    // Update Request Status and Add Result atomically (non-blocking simulation)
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
          title: "Result Recorded",
          description: `Laboratory results for ${newResult.patientName} have been uploaded.`,
        });
      });
  };

  const filteredRequests = (requests || []).filter(req => 
    req.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    req.testNames?.some((t: string) => t.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const pendingCount = (requests || []).filter(r => r.status === 'Pending').length;
  const completedCount = (requests || []).filter(r => r.status === 'Completed').length;

  return (
    <DashboardShell user={{ name: userProfile?.fullName || user?.email?.split('@')[0] || "Staff", role: userProfile?.role || "lab-technician" }}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline text-primary">Diagnostics Lab</h1>
            <p className="text-muted-foreground">Process test requests and manage clinical reports.</p>
          </div>
          
          <div className="flex items-center gap-2">
            <Card className="bg-primary/5 border-primary/20 p-2 px-4 flex items-center gap-4">
              <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase font-bold text-muted-foreground">Pending</span>
                <span className="text-lg font-bold text-primary">{pendingCount}</span>
              </div>
              <div className="h-8 w-px bg-primary/20" />
              <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase font-bold text-muted-foreground">Completed</span>
                <span className="text-lg font-bold text-emerald-600">{completedCount}</span>
              </div>
            </Card>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by patient name or test type..." 
              className="pl-8 bg-card" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button variant="outline" size="sm" className="bg-card">
            <Filter className="mr-2 h-4 w-4" /> All Departments
          </Button>
        </div>

        {/* Lab Requests Table */}
        <Card className="border-none shadow-sm overflow-hidden">
          <CardHeader className="bg-primary/5 pb-4">
            <CardTitle className="text-lg font-headline flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-primary" /> Test Request Queue
            </CardTitle>
            <CardDescription>Live feed of diagnostic tests ordered by hospital physicians.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead>Requested</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Tests Requested</TableHead>
                  <TableHead>Requested By</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingRequests ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                      <p className="mt-2 text-xs text-muted-foreground">Syncing analyzer data...</p>
                    </TableCell>
                  </TableRow>
                ) : filteredRequests.length > 0 ? (
                  filteredRequests.map((req) => (
                    <TableRow key={req.id} className="group hover:bg-muted/10 transition-colors">
                      <TableCell className="text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <Clock className="h-3 w-3" />
                          {req.requestedDate ? new Date(req.requestedDate).toLocaleDateString() : 'N/A'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold text-foreground">{req.patientName || 'Anonymous'}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {req.testNames?.map((test: string, i: number) => (
                            <Badge key={i} variant="secondary" className="text-[10px] bg-primary/5 text-primary border-primary/10">
                              {test}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        {req.doctorName || 'Attending Physician'}
                      </TableCell>
                      <TableCell>
                        <Badge 
                          className="rounded-full px-3 py-0 h-5"
                          variant={req.status === 'Pending' ? 'default' : 'secondary'}
                        >
                          {req.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {req.status === 'Pending' ? (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-primary hover:text-primary hover:bg-primary/10 font-bold text-xs"
                            onClick={() => handleOpenProcess(req)}
                          >
                            <Beaker className="mr-2 h-3 w-3" /> Process
                          </Button>
                        ) : (
                          <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50">
                            <CheckCircle2 className="mr-1 h-3 w-3" /> Completed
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
                        <p className="italic">No diagnostic requests found matching your search.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Record Result Dialog */}
      <Dialog open={isResultDialogOpen} onOpenChange={setIsResultDialogOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <form onSubmit={handleSubmitResult}>
            <DialogHeader>
              <DialogTitle className="font-headline flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-primary" /> Record Lab Results
              </DialogTitle>
              <DialogDescription>
                Provide detailed findings for the requested diagnostic tests.
              </DialogDescription>
            </DialogHeader>
            
            {selectedRequest && (
              <div className="grid gap-4 py-4">
                <div className="bg-muted/30 p-3 rounded-lg flex items-center justify-between border">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-muted-foreground">Patient</p>
                    <p className="text-sm font-semibold">{selectedRequest.patientName}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold uppercase text-muted-foreground">Tests</p>
                    <p className="text-sm font-semibold">{selectedRequest.testNames?.join(', ')}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="results">Clinical Findings & Observations</Label>
                  <Textarea 
                    id="results" 
                    placeholder="Enter detailed test results, abnormal findings, or clinical interpretations..." 
                    className="min-h-[150px]"
                    required
                    value={resultDetails}
                    onChange={(e) => setResultDetails(e.target.value)}
                  />
                </div>

                <div className="flex items-start gap-2 p-3 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-800 text-xs">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>
                    Recording these results will mark the test as <strong>Completed</strong> and notify the requesting physician for review.
                  </p>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsResultDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting || !resultDetails}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  "Submit Final Report"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
