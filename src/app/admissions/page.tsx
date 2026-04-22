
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
  Bed, 
  Plus, 
  Search, 
  Filter, 
  Loader2, 
  MoreVertical,
  Calendar,
  User,
  MapPin,
  Clock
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useFirebase, useCollection, useDoc, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp, query, orderBy, doc } from 'firebase/firestore';

export default function AdmissionsPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch profile to avoid premature fetch
  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userProfile } = useDoc(userProfileRef);

  // Firestore References - Guard with profile
  const admissionsRef = useMemoFirebase(() => {
    if (!firestore || !user || !userProfile) return null;
    return collection(firestore, 'admissions');
  }, [firestore, user, userProfile]);

  const patientsRef = useMemoFirebase(() => {
    if (!firestore || !user || !userProfile) return null;
    return collection(firestore, 'patients');
  }, [firestore, user, userProfile]);

  const sortedAdmissionsQuery = useMemoFirebase(() => {
    if (!admissionsRef) return null;
    return query(admissionsRef, orderBy('admissionDate', 'desc'));
  }, [admissionsRef]);

  const { data: admissions, isLoading: isLoadingAdmissions } = useCollection(sortedAdmissionsQuery);
  const { data: patients } = useCollection(patientsRef);

  const [formData, setFormData] = useState({
    patientId: '',
    admissionType: 'IPD',
    wardNumber: '',
    roomNumber: '',
    bedNumber: '',
    reason: '',
    status: 'Admitted'
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAdmitPatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!admissionsRef) return;
    setIsSubmitting(true);

    const selectedPatient = patients?.find(p => p.id === formData.patientId);
    
    const newAdmission = {
      patientId: formData.patientId,
      patientName: selectedPatient?.fullName || 'Unknown Patient',
      admissionDate: new Date().toISOString(),
      admissionType: formData.admissionType,
      wardNumber: formData.wardNumber,
      roomNumber: formData.roomNumber,
      bedNumber: formData.bedNumber,
      reasonForAdmission: formData.reason,
      currentStatus: formData.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    addDocumentNonBlocking(admissionsRef, newAdmission)
      .then(() => {
        setIsSubmitting(false);
        setIsDialogOpen(false);
        setFormData({
          patientId: '',
          admissionType: 'IPD',
          wardNumber: '',
          roomNumber: '',
          bedNumber: '',
          reason: '',
          status: 'Admitted'
        });
        toast({
          title: "Patient Admitted",
          description: `Successfully admitted ${newAdmission.patientName} to Ward ${formData.wardNumber}.`,
        });
      });
  };

  const filteredAdmissions = (admissions || []).filter(adm => 
    adm.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    adm.wardNumber?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardShell user={{ name: userProfile?.fullName || user?.email?.split('@')[0] || "Staff", role: userProfile?.role || "nurse" }}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline text-primary">Patient Admissions</h1>
            <p className="text-muted-foreground">Monitor inpatient status and manage bed allocations.</p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 shadow-md">
                <Plus className="mr-2 h-4 w-4" /> New Admission
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[550px]">
              <form onSubmit={handleAdmitPatient}>
                <DialogHeader>
                  <DialogTitle className="font-headline">Admit New Patient</DialogTitle>
                  <DialogDescription>
                    Assign a patient to a ward and record initial admission details.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="patient" className="text-right">Select Patient</Label>
                    <Select 
                      value={formData.patientId} 
                      onValueChange={(value) => handleInputChange('patientId', value)}
                      required
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select registered patient" />
                      </SelectTrigger>
                      <SelectContent>
                        {patients?.map((p) => (
                          <SelectItem key={p.id} value={p.id}>{p.fullName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="type" className="text-right">Type</Label>
                    <Select 
                      value={formData.admissionType} 
                      onValueChange={(value) => handleInputChange('admissionType', value)}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Admission type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="IPD">IPD (Inpatient)</SelectItem>
                        <SelectItem value="OPD">OPD (Outpatient)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="ward">Ward</Label>
                      <Input 
                        id="ward" 
                        placeholder="e.g. A1" 
                        value={formData.wardNumber}
                        onChange={(e) => handleInputChange('wardNumber', e.target.value)}
                        required={formData.admissionType === 'IPD'}
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="room">Room</Label>
                      <Input 
                        id="room" 
                        placeholder="e.g. 102" 
                        value={formData.roomNumber}
                        onChange={(e) => handleInputChange('roomNumber', e.target.value)}
                        required={formData.admissionType === 'IPD'}
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="bed">Bed</Label>
                      <Input 
                        id="bed" 
                        placeholder="e.g. B-5" 
                        value={formData.bedNumber}
                        onChange={(e) => handleInputChange('bedNumber', e.target.value)}
                        required={formData.admissionType === 'IPD'}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="reason" className="text-right">Reason</Label>
                    <Input 
                      id="reason" 
                      placeholder="Primary diagnosis or symptom" 
                      className="col-span-3" 
                      required 
                      value={formData.reason}
                      onChange={(e) => handleInputChange('reason', e.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      "Complete Admission"
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by patient name or ward..." 
              className="pl-8 bg-card" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button variant="outline" size="sm" className="bg-card">
            <Filter className="mr-2 h-4 w-4" /> All Wards
          </Button>
        </div>

        {/* Admissions Table */}
        <Card className="border-none shadow-sm overflow-hidden">
          <CardHeader className="bg-primary/5 pb-4">
            <CardTitle className="text-lg font-headline flex items-center gap-2">
              <Bed className="h-5 w-5 text-primary" /> Active Admissions
            </CardTitle>
            <CardDescription>Current inpatient occupancy and scheduled discharges.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead>Admission Date</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Location (W/R/B)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingAdmissions ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                      <p className="mt-2 text-xs text-muted-foreground">Syncing bed status...</p>
                    </TableCell>
                  </TableRow>
                ) : filteredAdmissions.length > 0 ? (
                  filteredAdmissions.map((adm) => (
                    <TableRow key={adm.id} className="group hover:bg-muted/10 transition-colors">
                      <TableCell className="text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3 w-3" />
                          {adm.admissionDate ? new Date(adm.admissionDate).toLocaleDateString() : 'N/A'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground">{adm.patientName}</span>
                          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <Clock className="h-2 w-2" /> 
                            Admitted {adm.admissionDate ? new Date(adm.admissionDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px] font-medium bg-secondary/10 text-secondary-foreground border-secondary/20">
                          {adm.admissionType}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {adm.admissionType === 'IPD' ? (
                          <div className="flex items-center gap-1 text-sm font-medium">
                            <MapPin className="h-3 w-3 text-primary/60" />
                            {adm.wardNumber} / {adm.roomNumber} / {adm.bedNumber}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">Outpatient</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge 
                          className="rounded-full px-3 py-0 h-5"
                          variant={adm.currentStatus === 'Admitted' ? 'default' : 'secondary'}
                        >
                          {adm.currentStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center">
                      <div className="flex flex-col items-center justify-center text-muted-foreground gap-2">
                        <Bed className="h-8 w-8 opacity-20" />
                        <p className="italic">No active admissions found matching your search.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
