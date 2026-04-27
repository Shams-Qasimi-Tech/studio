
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
  Clock,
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
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';
import { UserRole } from '@/lib/constants';

export default function AdmissionsPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRTL = language === 'fa';

  // Fetch profile to verify staff access
  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user?.uid]);
  const { data: userProfile, isLoading: isLoadingProfile } = useDoc(userProfileRef);

  const role = userProfile?.role as UserRole | undefined;

  // Firestore References - Guard with staff roles
  const admissionsRef = useMemoFirebase(() => {
    if (!firestore || !user || !role) return null;
    const staffRoles = ['admin', 'doctor', 'receptionist', 'nurse'];
    if (!staffRoles.includes(role)) return null;
    return collection(firestore, 'admissions');
  }, [firestore, user?.uid, role]);

  const patientsRef = useMemoFirebase(() => {
    if (!firestore || !user || !role) return null;
    const staffRoles = ['admin', 'doctor', 'receptionist', 'nurse'];
    if (!staffRoles.includes(role)) return null;
    return collection(firestore, 'patients');
  }, [firestore, user?.uid, role]);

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
          title: t.admissionCompleted || (language === 'fa' ? "بیمار پذیرش شد" : "Patient Admitted"),
          description: language === 'fa' ? `پذیرش ${newAdmission.patientName} با موفقیت انجام شد.` : `Successfully admitted ${newAdmission.patientName}.`,
        });
      });
  };

  const filteredAdmissions = (admissions || []).filter(adm => 
    adm.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    adm.wardNumber?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoadingProfile) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!role || !['admin', 'doctor', 'receptionist', 'nurse'].includes(role)) {
    return (
      <DashboardShell user={{ name: userProfile?.fullName || user?.email?.split('@')[0] || "Staff", role: role || 'patient' }}>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <ShieldAlert className="h-12 w-12 text-destructive" />
          <h1 className="text-xl font-bold">{isRTL ? "عدم دسترسی" : "Access Denied"}</h1>
          <p className="text-muted-foreground text-center max-w-xs">
            {isRTL 
              ? "شما اجازه دسترسی به ماژول پذیرش بیماران را ندارید." 
              : "You do not have permission to access the admissions module."}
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
            <h1 className="text-3xl font-bold tracking-tight font-headline text-primary">{t.patientAdmissions}</h1>
            <p className="text-muted-foreground">{t.monitorInpatientStatus}</p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 shadow-md">
                <Plus className={cn("h-4 w-4", isRTL ? "ml-2" : "mr-2")} /> {t.newAdmission}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[550px]">
              <form onSubmit={handleAdmitPatient}>
                <DialogHeader className={isRTL ? "text-right" : ""}>
                  <DialogTitle className="font-headline">{t.admitNewPatient}</DialogTitle>
                  <DialogDescription>
                    {t.assignPatientToWard}
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className={cn("grid grid-cols-4 items-center gap-4", isRTL ? "flex-row-reverse" : "")}>
                    <Label htmlFor="patient" className={isRTL ? "text-left" : "text-right"}>{t.selectPatient}</Label>
                    <Select 
                      value={formData.patientId} 
                      onValueChange={(value) => handleInputChange('patientId', value)}
                      required
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder={t.selectRegisteredPatient} />
                      </SelectTrigger>
                      <SelectContent>
                        {patients?.map((p) => (
                          <SelectItem key={p.id} value={p.id}>{p.fullName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className={cn("grid grid-cols-4 items-center gap-4", isRTL ? "flex-row-reverse" : "")}>
                    <Label htmlFor="type" className={isRTL ? "text-left" : "text-right"}>{t.type}</Label>
                    <Select 
                      value={formData.admissionType} 
                      onValueChange={(value) => handleInputChange('admissionType', value)}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder={t.admissionType} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="IPD">{t.ipd}</SelectItem>
                        <SelectItem value="OPD">{t.opd}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className={cn("grid grid-cols-3 gap-4", isRTL ? "flex-row-reverse" : "")}>
                    <div className={cn("flex flex-col gap-2", isRTL ? "text-right" : "")}>
                      <Label htmlFor="ward">{t.ward}</Label>
                      <Input 
                        id="ward" 
                        placeholder={isRTL ? "بخش" : "Ward"} 
                        value={formData.wardNumber}
                        onChange={(e) => handleInputChange('wardNumber', e.target.value)}
                        required={formData.admissionType === 'IPD'}
                        className={isRTL ? "text-right" : ""}
                      />
                    </div>
                    <div className={cn("flex flex-col gap-2", isRTL ? "text-right" : "")}>
                      <Label htmlFor="room">{t.room}</Label>
                      <Input 
                        id="room" 
                        placeholder={isRTL ? "اتاق" : "Room"} 
                        value={formData.roomNumber}
                        onChange={(e) => handleInputChange('roomNumber', e.target.value)}
                        required={formData.admissionType === 'IPD'}
                        className={isRTL ? "text-right" : ""}
                      />
                    </div>
                    <div className={cn("flex flex-col gap-2", isRTL ? "text-right" : "")}>
                      <Label htmlFor="bed">{t.bed}</Label>
                      <Input 
                        id="bed" 
                        placeholder={isRTL ? "تخت" : "Bed"} 
                        value={formData.bedNumber}
                        onChange={(e) => handleInputChange('bedNumber', e.target.value)}
                        required={formData.admissionType === 'IPD'}
                        className={isRTL ? "text-right" : ""}
                      />
                    </div>
                  </div>

                  <div className={cn("grid grid-cols-4 items-center gap-4", isRTL ? "flex-row-reverse" : "")}>
                    <Label htmlFor="reason" className={isRTL ? "text-left" : "text-right"}>{t.reason}</Label>
                    <Input 
                      id="reason" 
                      placeholder={t.primaryDiagnosis} 
                      className={cn("col-span-3", isRTL ? "text-right" : "")} 
                      required 
                      value={formData.reason}
                      onChange={(e) => handleInputChange('reason', e.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter className={isRTL ? "flex-row-reverse" : ""}>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>{t.cancel}</Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className={cn("h-4 w-4 animate-spin", isRTL ? "ml-2" : "mr-2")} />
                        {t.processing}
                      </>
                    ) : (
                      t.completeAdmission
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className={cn("flex flex-col gap-4 md:flex-row md:items-center", isRTL ? "md:flex-row-reverse" : "")}>
          <div className="relative flex-1">
            <Search className={cn("absolute top-2.5 h-4 w-4 text-muted-foreground", isRTL ? "right-2.5" : "left-2.5")} />
            <Input 
              placeholder={t.searchByPatientOrWard} 
              className={cn("bg-card", isRTL ? "pr-8 text-right" : "pl-8")} 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button variant="outline" size="sm" className="bg-card">
            <Filter className={cn("h-4 w-4", isRTL ? "ml-2" : "mr-2")} /> {t.allWards}
          </Button>
        </div>

        <Card className="border-none shadow-sm overflow-hidden">
          <CardHeader className="bg-primary/5 pb-4">
            <CardTitle className={cn("text-lg font-headline flex items-center gap-2", isRTL ? "flex-row-reverse" : "")}>
              <Bed className="h-5 w-5 text-primary" /> {t.activeAdmissions}
            </CardTitle>
            <CardDescription className={isRTL ? "text-right" : ""}>{t.occupancyDescription}</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.admissionDate}</TableHead>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.patient}</TableHead>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.type}</TableHead>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.location}</TableHead>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.status}</TableHead>
                  <TableHead className={isRTL ? "text-left" : "text-right"}>{t.actions}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingAdmissions ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                      <p className="mt-2 text-xs text-muted-foreground">{t.syncingBedStatus}</p>
                    </TableCell>
                  </TableRow>
                ) : filteredAdmissions.length > 0 ? (
                  filteredAdmissions.map((adm) => (
                    <TableRow key={adm.id} className="group hover:bg-muted/10 transition-colors">
                      <TableCell className={cn("text-muted-foreground", isRTL ? "text-right" : "")}>
                        <div className={cn("flex items-center gap-2", isRTL ? "flex-row-reverse" : "")}>
                          <Calendar className="h-3 w-3" />
                          {adm.admissionDate ? new Date(adm.admissionDate).toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US') : 'N/A'}
                        </div>
                      </TableCell>
                      <TableCell className={isRTL ? "text-right" : ""}>
                        <div className={cn("flex flex-col", isRTL ? "items-end" : "")}>
                          <span className="font-semibold text-foreground">{adm.patientName}</span>
                          <span className={cn("text-[10px] text-muted-foreground flex items-center gap-1", isRTL ? "flex-row-reverse" : "")}>
                            <Clock className="h-2 w-2" /> 
                            {t.admitted} {adm.admissionDate ? new Date(adm.admissionDate).toLocaleTimeString(language === 'fa' ? 'fa-IR' : 'en-US', { hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className={isRTL ? "text-right" : ""}>
                        <Badge variant="outline" className="text-[10px] font-medium bg-secondary/10 text-secondary-foreground border-secondary/20">
                          {adm.admissionType === 'IPD' ? t.ipd : t.opd}
                        </Badge>
                      </TableCell>
                      <TableCell className={isRTL ? "text-right" : ""}>
                        {adm.admissionType === 'IPD' ? (
                          <div className={cn("flex items-center gap-1 text-sm font-medium", isRTL ? "flex-row-reverse" : "")}>
                            <MapPin className="h-3 w-3 text-primary/60" />
                            {adm.wardNumber} / {adm.roomNumber} / {adm.bedNumber}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">{t.outpatient}</span>
                        )}
                      </TableCell>
                      <TableCell className={isRTL ? "text-right" : ""}>
                        <Badge 
                          className="rounded-full px-3 py-0 h-5"
                          variant={adm.currentStatus === 'Admitted' ? 'default' : 'secondary'}
                        >
                          {adm.currentStatus === 'Admitted' ? t.admitted : adm.currentStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className={isRTL ? "text-left" : "text-right"}>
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
                        <p className="italic">{t.noActiveAdmissionsFound}</p>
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
