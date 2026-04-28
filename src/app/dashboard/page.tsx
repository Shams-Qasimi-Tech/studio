
"use client"

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { StatsCard } from '@/components/dashboard/stats-card';
import { 
  Users, 
  CreditCard, 
  Loader2, 
  CalendarCheck, 
  Bed, 
  UserPlus, 
  FlaskConical,
  Clock,
  ClipboardList,
  HeartPulse,
  LogOut,
  ShieldAlert,
  Calendar,
  FileText,
  ChevronRight,
  Download,
  AlertCircle,
  Receipt,
  CheckCircle2,
  XCircle,
  Stethoscope
} from 'lucide-react';
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent,
  CardDescription
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area
} from 'recharts';
import { useFirebase, useCollection, useDoc, useMemoFirebase, updateDocumentNonBlocking, setDocumentNonBlocking } from '@/firebase';
import { collection, query, orderBy, limit, doc, where, serverTimestamp } from 'firebase/firestore';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';
import { UserRole } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';

const revenueData = [
  { name: 'Sat', value: 4000 },
  { name: 'Sun', value: 3000 },
  { name: 'Mon', value: 2000 },
  { name: 'Tue', value: 2780 },
  { name: 'Wed', value: 1890 },
  { name: 'Thu', value: 2390 },
  { name: 'Fri', value: 3490 },
];

export default function Dashboard() {
  const { firestore, user, isUserLoading } = useFirebase();
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const isRTL = language === 'fa';
  
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const userId = user?.uid;

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !userId) return null;
    return doc(firestore, 'users', userId);
  }, [firestore, userId]);
  const { data: userProfile, isLoading: isLoadingProfile } = useDoc(userProfileRef);

  const role = userProfile?.role as UserRole | undefined;

  // Authorization Guard
  const roleLookupRef = useMemoFirebase(() => {
    if (!firestore || !userId || !role || role === 'patient') return null;
    const roleCol = role === 'doctor' ? 'doctors' : `roles_${role.replace('-', '_')}`;
    return doc(firestore, roleCol, userId);
  }, [firestore, userId, role]);

  const { data: roleLookup, isLoading: isRoleLookupLoading } = useDoc(roleLookupRef);
  const isAuthorizedStaff = role && role !== 'patient' && !!roleLookup;

  // --- Admin Specific: Pending Doctor Approvals ---
  const pendingDoctorsQuery = useMemoFirebase(() => {
    if (!firestore || role !== 'admin') return null;
    return query(
      collection(firestore, 'users'),
      where('role', '==', 'doctor'),
      where('status', '==', 'pending')
    );
  }, [firestore, role]);
  const { data: pendingDoctors } = useCollection(pendingDoctorsQuery);

  // --- Staff Specific References ---
  const patientsRef = useMemoFirebase(() => {
    if (!firestore || !userId || !isAuthorizedStaff) return null;
    const staffRoles = ['admin', 'doctor', 'receptionist', 'nurse'];
    if (!staffRoles.includes(role as string)) return null;
    return collection(firestore, 'patients');
  }, [firestore, userId, isAuthorizedStaff, role]);

  const staffAppointmentsRef = useMemoFirebase(() => {
    if (!firestore || !userId || !isAuthorizedStaff) return null;
    const staffRoles = ['admin', 'doctor', 'receptionist', 'nurse'];
    if (!staffRoles.includes(role as string)) return null;
    return collection(firestore, 'appointments');
  }, [firestore, userId, isAuthorizedStaff, role]);

  const labRequestsRef = useMemoFirebase(() => {
    if (!firestore || !userId || !isAuthorizedStaff) return null;
    const permittedRoles = ['admin', 'doctor', 'nurse', 'lab-technician'];
    if (!permittedRoles.includes(role as string)) return null;
    return collection(firestore, 'lab_test_requests');
  }, [firestore, userId, isAuthorizedStaff, role]);

  const admissionsRef = useMemoFirebase(() => {
    if (!firestore || !userId || !isAuthorizedStaff) return null;
    const staffRoles = ['admin', 'doctor', 'receptionist', 'nurse'];
    if (!staffRoles.includes(role as string)) return null;
    return collection(firestore, 'admissions');
  }, [firestore, userId, isAuthorizedStaff, role]);

  const { data: staffPatients } = useCollection(patientsRef);
  const { data: staffAppointments } = useCollection(staffAppointmentsRef);
  const { data: staffLabRequests } = useCollection(labRequestsRef);
  const { data: staffAdmissions } = useCollection(admissionsRef);

  // --- Patient Specific References ---
  const patientAppointmentsQuery = useMemoFirebase(() => {
    if (!firestore || !userId || role !== 'patient') return null;
    return query(collection(firestore, 'appointments'), where('patientId', '==', userId), limit(50));
  }, [firestore, userId, role]);

  const patientEmrsQuery = useMemoFirebase(() => {
    if (!firestore || !userId || role !== 'patient') return null;
    return query(collection(firestore, 'emrs'), where('patientId', '==', userId), limit(50));
  }, [firestore, userId, role]);

  const patientLabsQuery = useMemoFirebase(() => {
    if (!firestore || !userId || role !== 'patient') return null;
    return query(collection(firestore, 'lab_test_requests'), where('patientId', '==', userId), limit(50));
  }, [firestore, userId, role]);

  const patientInvoicesQuery = useMemoFirebase(() => {
    if (!firestore || !userId || role !== 'patient') return null;
    return query(collection(firestore, 'invoices'), where('patientId', '==', userId), limit(50));
  }, [firestore, userId, role]);

  const { data: rawPatientAppointments } = useCollection(patientAppointmentsQuery);
  const { data: rawPatientEmrs } = useCollection(patientEmrsQuery);
  const { data: rawPatientLabs } = useCollection(patientLabsQuery);
  const { data: rawPatientInvoices } = useCollection(patientInvoicesQuery);

  const patientAppointments = useMemo(() => {
    if (!rawPatientAppointments) return null;
    return [...rawPatientAppointments].sort((a, b) => new Date(a.appointmentDateTime || 0).getTime() - new Date(b.appointmentDateTime || 0).getTime()).slice(0, 5);
  }, [rawPatientAppointments]);

  const patientEmrs = useMemo(() => {
    if (!rawPatientEmrs) return null;
    return [...rawPatientEmrs].sort((a, b) => new Date(b.visitDate || 0).getTime() - new Date(a.visitDate || 0).getTime()).slice(0, 3);
  }, [rawPatientEmrs]);

  const patientLabs = useMemo(() => {
    if (!rawPatientLabs) return null;
    return [...rawPatientLabs].sort((a, b) => new Date(b.requestedDate || 0).getTime() - new Date(a.requestedDate || 0).getTime()).slice(0, 5);
  }, [rawPatientLabs]);

  const patientInvoices = useMemo(() => {
    if (!rawPatientInvoices) return null;
    return [...rawPatientInvoices].sort((a, b) => new Date(b.invoiceDate || 0).getTime() - new Date(a.invoiceDate || 0).getTime()).slice(0, 3);
  }, [rawPatientInvoices]);
  
  const displayUser = useMemo(() => ({
    name: userProfile?.fullName || user?.email?.split('@')[0] || "Staff",
    role: role || 'patient',
    avatar: `https://picsum.photos/seed/${userId || 'staff'}/100/100`
  }), [userProfile?.fullName, user?.email, userId, role]);

  const metrics = useMemo(() => {
    if (!mounted) return { pendingLabs: 0, todayAdmissions: 0, discharged: 0, availableBeds: 24 };
    const today = new Date().toISOString().split('T')[0];
    return {
      pendingLabs: staffLabRequests?.filter(r => r.status === 'Pending').length || 0,
      todayAdmissions: staffAdmissions?.filter(a => a.admissionDate?.startsWith(today)).length || 0,
      discharged: staffAdmissions?.filter(a => a.currentStatus === 'Discharged').length || 0,
      availableBeds: 24 - (staffAdmissions?.filter(a => a.currentStatus === 'Admitted').length || 0)
    };
  }, [staffLabRequests, staffAdmissions, mounted]);

  const handleApproveDoctor = (doctor: any) => {
    if (!firestore) return;
    const userRef = doc(firestore, 'users', doctor.id);
    const doctorRef = doc(firestore, 'doctors', doctor.id);

    // 1. Update User Profile
    updateDocumentNonBlocking(userRef, {
      status: 'active',
      isApproved: true,
      updatedAt: serverTimestamp()
    });

    // 2. Create entry in doctors lookup collection to grant security rule permissions
    setDocumentNonBlocking(doctorRef, {
      id: doctor.id,
      fullName: doctor.fullName,
      specialization: doctor.specialization,
      contactNumber: doctor.phoneNumber,
      email: doctor.email,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }, { merge: true });

    toast({
      title: t.doctorApproved,
      description: `${doctor.fullName} has been granted access.`,
    });
  };

  const handleRejectDoctor = (doctorId: string) => {
    if (!firestore) return;
    const userRef = doc(firestore, 'users', doctorId);
    updateDocumentNonBlocking(userRef, {
      status: 'rejected',
      updatedAt: serverTimestamp()
    });
    toast({
      variant: "destructive",
      title: t.doctorRejected,
    });
  };

  if (!mounted || isUserLoading || isLoadingProfile || (role && role !== 'patient' && isRoleLookupLoading)) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const renderAdminDashboard = () => (
    <div className="grid gap-6">
      {pendingDoctors && pendingDoctors.length > 0 && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className={isRTL ? "text-right" : ""}>
            <CardTitle className="text-lg font-headline flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-primary" /> {t.doctorApprovalRequests}
            </CardTitle>
            <CardDescription>{t.pendingDoctorsDesc}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {pendingDoctors.map((docItem) => (
              <div key={docItem.id} className={cn("flex flex-col md:flex-row md:items-center justify-between p-4 bg-background rounded-xl border gap-4", isRTL ? "md:flex-row-reverse text-right" : "")}>
                <div className={cn("flex items-center gap-4", isRTL ? "flex-row-reverse" : "")}>
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                    {docItem.fullName?.[0]}
                  </div>
                  <div>
                    <p className="font-bold text-sm">{docItem.fullName}</p>
                    <p className="text-xs text-muted-foreground">{docItem.qualification} • {docItem.specialization}</p>
                  </div>
                </div>
                <div className={cn("flex items-center gap-2", isRTL ? "flex-row-reverse" : "")}>
                  <Button size="sm" variant="outline" className="text-destructive border-destructive/20" onClick={() => handleRejectDoctor(docItem.id)}>
                    <XCircle className="h-4 w-4 mr-2" /> {t.reject}
                  </Button>
                  <Button size="sm" className="bg-primary" onClick={() => handleApproveDoctor(docItem)}>
                    <CheckCircle2 className="h-4 w-4 mr-2" /> {t.approve}
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard title={t.totalPatients} value={staffPatients?.length || '0'} icon={Users} trend={{ value: 12, isUp: true }} />
        <StatsCard title={t.revenue} value="$45,200" icon={CreditCard} variant="primary" trend={{ value: 8, isUp: true }} />
        <StatsCard title={t.availableBeds} value={metrics.availableBeds} icon={Bed} className="border border-primary/20" />
        <StatsCard title={t.appointments} value={staffAppointments?.length || '0'} icon={CalendarCheck} trend={{ value: 5, isUp: false }} />
        
        <StatsCard title={t.pendingLabResults} value={metrics.pendingLabs} icon={FlaskConical} />
        <StatsCard title={t.todayAdmissions} value={metrics.todayAdmissions} icon={UserPlus} variant={metrics.todayAdmissions > 0 ? 'primary' : 'default'} />
        <StatsCard title={t.dischargedPatients} value={metrics.discharged} icon={LogOut} />
        <StatsCard title={t.approvals} value={pendingDoctors?.length || 0} icon={ShieldAlert} />
      </div>
      
      <div className="grid gap-6 lg:grid-cols-7">
        <Card className="lg:col-span-4 border-none shadow-sm">
          <CardHeader>
            <CardTitle>{t.revenue}</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} orientation={isRTL ? 'right' : 'left'} />
                <Tooltip />
                <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" fillOpacity={0.1} fill="hsl(var(--primary))" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="lg:col-span-3 border-none shadow-sm">
          <CardHeader>
            <CardTitle>{t.recentActivity}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {staffAppointments?.slice(0, 4).map((apt) => (
              <div key={apt.id} className={cn("flex items-center gap-3 p-3 rounded-lg border bg-muted/20", isRTL ? "flex-row-reverse text-right" : "")}>
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary"><Clock className="h-4 w-4" /></div>
                <div className="flex-1">
                  <p className="text-xs font-bold">{apt.patientName}</p>
                  <p className="text-[10px] text-muted-foreground">{apt.type}</p>
                </div>
                <Badge variant="outline" className="text-[10px]">{t[apt.status?.toLowerCase() as keyof typeof t] || apt.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderDoctorDashboard = () => (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard title={isRTL ? "نوبت‌های امروز" : "Today's Visits"} value="14" icon={CalendarCheck} variant="primary" />
        <StatsCard title={isRTL ? "کل بیماران من" : "My Patients"} value="842" icon={Users} />
        <StatsCard title={isRTL ? "گزارش‌های جدید" : "New Reports"} value={metrics.pendingLabs} icon={ClipboardList} />
        <StatsCard title={isRTL ? "ساعات بالینی" : "Clinical Hours"} value="120" icon={Clock} />
      </div>
      <Card className="border-none shadow-sm">
        <CardHeader className={cn("flex flex-row items-center justify-between", isRTL ? "flex-row-reverse" : "")}>
          <CardTitle>{t.upcomingAppointments}</CardTitle>
          <Link href="/appointments" className="text-xs text-primary font-bold">{t.viewAll}</Link>
        </CardHeader>
        <CardContent className="space-y-4">
          {staffAppointments?.map((apt) => (
            <div key={apt.id} className={cn("flex items-center justify-between p-4 rounded-xl border", isRTL ? "flex-row-reverse" : "")}>
              <div className={cn("flex items-center gap-3", isRTL ? "flex-row-reverse" : "")}>
                <Avatar className="h-10 w-10"><AvatarFallback>{apt.patientName?.[0]}</AvatarFallback></Avatar>
                <div className={isRTL ? "text-right" : ""}>
                  <p className="font-bold text-sm">{apt.patientName}</p>
                  <p className="text-[10px] text-muted-foreground">{apt.appointmentDateTime ? new Date(apt.appointmentDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '09:00'}</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" className="text-primary font-bold text-xs">{isRTL ? "مشاهده" : "View"}</Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );

  const renderPatientDashboard = () => (
    <div className="flex flex-col gap-6">
      <div className={cn("p-8 rounded-3xl bg-primary text-primary-foreground shadow-xl relative overflow-hidden", isRTL ? "text-right" : "")}>
        <div className="relative z-10">
          <h2 className="text-3xl font-bold font-headline mb-2">{t.welcome}, {displayUser.name}</h2>
          <p className="opacity-90 max-w-md">{t.medicalRecordSummary}</p>
        </div>
        <HeartPulse className="absolute bottom-[-20px] right-[-20px] h-48 w-48 opacity-10" />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-6">
          <Card className="border-none shadow-sm overflow-hidden">
            <CardHeader className={cn("flex flex-row items-center justify-between bg-primary/5", isRTL ? "flex-row-reverse" : "")}>
              <div className={isRTL ? "text-right" : ""}>
                <CardTitle className="text-lg font-headline flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" /> {t.upcomingAppointments}
                </CardTitle>
                <CardDescription className="text-xs">{t.manageSchedules}</CardDescription>
              </div>
              <Link href="/my-appointments" className="text-xs font-bold text-primary hover:underline">{t.viewAll}</Link>
            </CardHeader>
            <CardContent className="p-0">
              {patientAppointments && patientAppointments.length > 0 ? (
                <div className="divide-y">
                  {patientAppointments.map((apt) => (
                    <div key={apt.id} className={cn("p-4 flex items-center justify-between hover:bg-muted/30 transition-colors", isRTL ? "flex-row-reverse" : "")}>
                      <div className={cn("flex items-center gap-4", isRTL ? "flex-row-reverse" : "")}>
                        <div className="bg-primary/10 p-2 rounded-lg text-primary">
                          <Clock className="h-5 w-5" />
                        </div>
                        <div className={isRTL ? "text-right" : ""}>
                          <p className="font-bold text-sm">{apt.doctorName || "Dr. Staff"}</p>
                          <div className={cn("flex items-center gap-2 text-xs text-muted-foreground mt-0.5", isRTL ? "flex-row-reverse" : "")}>
                            <span>{new Date(apt.appointmentDateTime).toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US')}</span>
                            <span>•</span>
                            <span>{new Date(apt.appointmentDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px] font-bold h-6">{t[apt.status?.toLowerCase() as keyof typeof t] || apt.status}</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-12 text-center text-muted-foreground italic flex flex-col items-center gap-2">
                  <CalendarCheck className="h-10 w-10 opacity-10" />
                  <p className="text-sm">{t.noUpcomingAppointments}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm overflow-hidden">
            <CardHeader className={cn("flex flex-row items-center justify-between bg-primary/5", isRTL ? "flex-row-reverse" : "")}>
              <div className={isRTL ? "text-right" : ""}>
                <CardTitle className="text-lg font-headline flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" /> {t.medicalHistory}
                </CardTitle>
                <CardDescription className="text-xs">{t.manageMedicalRecords}</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {patientEmrs && patientEmrs.length > 0 ? (
                <div className="divide-y">
                  {patientEmrs.map((record) => (
                    <div key={record.id} className={cn("p-5 group hover:bg-muted/10 transition-colors", isRTL ? "text-right" : "")}>
                      <div className={cn("flex items-start justify-between mb-2", isRTL ? "flex-row-reverse" : "")}>
                        <div>
                          <p className="font-bold text-foreground">
                            {record.diagnosis?.join(', ') || t.checkup}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {t.doctor}: {record.doctorName || 'Attending Physician'} • {new Date(record.visitDate).toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US')}
                          </p>
                        </div>
                        <Button variant="outline" size="sm" className="h-7 text-[10px] font-bold group-hover:bg-primary group-hover:text-white transition-all">
                          {t.viewAll} <ChevronRight className={cn("h-3 w-3 ml-1", isRTL ? "rotate-180 mr-1 ml-0" : "")} />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 italic leading-relaxed">
                        {record.notes}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-12 text-center text-muted-foreground italic flex flex-col items-center gap-2">
                  <ClipboardList className="h-10 w-10 opacity-10" />
                  <p className="text-sm">{t.noRecordsFound}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Card className="border-none shadow-sm overflow-hidden">
            <CardHeader className={cn("bg-primary/5 pb-4", isRTL ? "text-right" : "")}>
              <CardTitle className="text-md font-headline flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-primary" /> {t.laboratory}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {patientLabs && patientLabs.length > 0 ? (
                <div className="divide-y">
                  {patientLabs.map((lab) => (
                    <div key={lab.id} className={cn("p-4 hover:bg-muted/20 transition-colors", isRTL ? "text-right" : "")}>
                      <p className="text-xs font-bold truncate">{lab.testNames?.join(', ')}</p>
                      <div className={cn("flex items-center justify-between mt-2", isRTL ? "flex-row-reverse" : "")}>
                        <Badge variant={lab.status === 'Completed' ? 'default' : 'secondary'} className="text-[9px] h-5">
                          {t[lab.status?.toLowerCase() as keyof typeof t] || lab.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-muted-foreground italic text-xs">
                  {t.noLabResultsFound}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm overflow-hidden">
            <CardHeader className={cn("bg-primary/5 pb-4", isRTL ? "text-right" : "")}>
              <CardTitle className="text-md font-headline flex items-center gap-2">
                <Receipt className="h-4 w-4 text-primary" /> {t.billing}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {patientInvoices && patientInvoices.length > 0 ? (
                <div className="divide-y">
                  {patientInvoices.map((invoice) => (
                    <div key={invoice.id} className={cn("p-4", isRTL ? "text-right" : "")}>
                      <div className={cn("flex items-center justify-between mb-2", isRTL ? "flex-row-reverse" : "")}>
                        <span className="text-xs font-bold">${invoice.totalAmount}</span>
                        <Badge className={cn("text-[9px] h-5", invoice.status === 'Paid' ? 'bg-emerald-500' : 'bg-destructive')}>
                          {t[invoice.status?.toLowerCase() as keyof typeof t] || invoice.status}
                        </Badge>
                      </div>
                      <div className={cn("flex items-center justify-between", isRTL ? "flex-row-reverse" : "")}>
                        <p className="text-[10px] text-muted-foreground">{new Date(invoice.invoiceDate).toLocaleDateString()}</p>
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-primary"><Download className="h-3 w-3" /></Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-muted-foreground italic text-xs">
                  {t.noInvoicesFound}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );

  const renderDashboardByRole = () => {
    switch (role) {
      case 'admin':
      case 'receptionist':
      case 'accountant':
        return renderAdminDashboard();
      case 'doctor':
      case 'nurse':
        return renderDoctorDashboard();
      case 'patient':
        return renderPatientDashboard();
      default:
        return (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <ShieldAlert className="h-12 w-12 mb-4 opacity-20" />
            <p>{isRTL ? "دسترسی به داشبورد محدود شده است." : "Dashboard access restricted."}</p>
          </div>
        );
    }
  };

  return (
    <DashboardShell user={displayUser}>
      <div className="flex flex-col gap-6">
        <div className={cn("flex flex-col gap-1", isRTL ? "text-right" : "")}>
          <h1 className="text-3xl font-bold tracking-tight font-headline text-primary">{t.dashboard}</h1>
          <p className="text-muted-foreground">{t.realTimeOverview}</p>
        </div>
        {renderDashboardByRole()}
      </div>
    </DashboardShell>
  );
}
