
"use client"

import React, { useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { StatsCard } from '@/components/dashboard/stats-card';
import { 
  Users, 
  Activity, 
  CreditCard, 
  Loader2, 
  CalendarCheck, 
  Bed, 
  Home, 
  UserPlus, 
  Flame, 
  Stethoscope, 
  Search,
  FlaskConical,
  Pill,
  ClipboardList,
  Clock,
  ChevronRight,
  TrendingUp,
  AlertCircle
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, AreaChart, Area
} from 'recharts';
import { useFirebase, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit, doc, where } from 'firebase/firestore';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { UserRole } from '@/lib/constants';

// Sample Data for Charts
const revenueData = [
  { name: 'Sat', value: 4000 },
  { name: 'Sun', value: 3000 },
  { name: 'Mon', value: 2000 },
  { name: 'Tue', value: 2780 },
  { name: 'Wed', value: 1890 },
  { name: 'Thu', value: 2390 },
  { name: 'Fri', value: 3490 },
];

const patientTrafficData = [
  { name: '08:00', value: 12 },
  { name: '10:00', value: 34 },
  { name: '12:00', value: 45 },
  { name: '14:00', value: 30 },
  { name: '16:00', value: 55 },
  { name: '18:00', value: 20 },
];

const roomAvailability = [
  { name: 'General Ward', count: 56, icon: Bed, color: 'text-purple-500' },
  { name: 'Private Room', count: 45, icon: Home, color: 'text-emerald-500' },
  { name: 'Semi-private', count: 32, icon: UserPlus, color: 'text-yellow-500' },
  { name: 'Emergency Room', count: 12, icon: Flame, color: 'text-red-500' },
];

export default function Dashboard() {
  const { firestore, user, isUserLoading } = useFirebase();
  const { t, language } = useLanguage();
  const [activitySearch, setActivitySearch] = useState('');
  const isRTL = language === 'fa';

  // Fetch user profile first to confirm professional identity
  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userProfile, isLoading: isLoadingProfile } = useDoc(userProfileRef);

  const role = (userProfile?.role as UserRole) || 'nurse';

  // Gated Firestore References - prevent fetching until profile is fully confirmed on client
  // and check for role-based permissions to avoid Security Rule violations
  const patientsRef = useMemoFirebase(() => {
    if (!firestore || !user || !userProfile) return null;
    return collection(firestore, 'patients');
  }, [firestore, user, userProfile]);

  const appointmentsRef = useMemoFirebase(() => {
    if (!firestore || !user || !userProfile) return null;
    return collection(firestore, 'appointments');
  }, [firestore, user, userProfile]);

  const labRequestsRef = useMemoFirebase(() => {
    if (!firestore || !user || !userProfile) return null;
    // Security Rules Check: only admin, doctor, nurse, lab-tech can list lab_test_requests
    const permittedRoles = ['admin', 'doctor', 'nurse', 'lab-technician'];
    if (!permittedRoles.includes(userProfile.role)) return null;
    return collection(firestore, 'lab_test_requests');
  }, [firestore, user, userProfile]);

  const admissionsRef = useMemoFirebase(() => {
    if (!firestore || !user || !userProfile) return null;
    return collection(firestore, 'admissions');
  }, [firestore, user, userProfile]);

  // Queries
  const recentAppointmentsQuery = useMemoFirebase(() => {
    if (!appointmentsRef) return null;
    return query(appointmentsRef, orderBy('appointmentDateTime', 'desc'), limit(5));
  }, [appointmentsRef]);

  const pendingLabsQuery = useMemoFirebase(() => {
    if (!labRequestsRef) return null;
    return query(labRequestsRef, where('status', '==', 'Pending'), limit(5));
  }, [labRequestsRef]);

  const activeAdmissionsQuery = useMemoFirebase(() => {
    if (!admissionsRef) return null;
    return query(admissionsRef, where('currentStatus', '==', 'Admitted'), limit(5));
  }, [admissionsRef]);

  const { data: patients } = useCollection(patientsRef);
  const { data: appointments } = useCollection(recentAppointmentsQuery);
  const { data: labRequests } = useCollection(pendingLabsQuery);
  const { data: activeAdmissions } = useCollection(activeAdmissionsQuery);

  const displayUser = {
    name: userProfile?.fullName || user?.email?.split('@')[0] || "Staff",
    role: role,
    avatar: `https://picsum.photos/seed/${user?.uid || 'staff'}/100/100`
  };

  if (isUserLoading || isLoadingProfile) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">{isRTL ? "در حال همگام‌سازی داشبورد..." : "Synchronizing your dashboard..."}</p>
        </div>
      </div>
    );
  }

  // --- RENDER HELPERS BY ROLE ---

  const renderAdminDashboard = () => (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard title={t.totalPatients} value={patients?.length || '12,400'} icon={Users} trend={{ value: 12, isUp: true }} />
        <StatsCard title={t.revenue} value="$45,200" icon={CreditCard} variant="primary" trend={{ value: 8, isUp: true }} />
        <StatsCard title={t.totalDoctors} value="48" icon={Stethoscope} trend={{ value: 2, isUp: true }} />
        <StatsCard title={t.appointments} value="120" icon={CalendarCheck} trend={{ value: 5, isUp: false }} />
      </div>
      <div className="grid gap-6 lg:grid-cols-7">
        <Card className="lg:col-span-4 border-none shadow-sm">
          <CardHeader>
            <CardTitle>{t.revenue}</CardTitle>
            <CardDescription>{isRTL ? "روند درآمد هفتگی" : "Weekly revenue trends"}</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} orientation={isRTL ? 'right' : 'left'} />
                <Tooltip />
                <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorValue)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="lg:col-span-3 border-none shadow-sm">
          <CardHeader>
            <CardTitle>{t.recentActivity}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {appointments?.slice(0, 4).map((apt) => (
              <div key={apt.id} className={cn("flex items-center gap-3 p-3 rounded-lg border bg-muted/20", isRTL ? "flex-row-reverse" : "")}>
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary"><Clock className="h-4 w-4" /></div>
                <div className={cn("flex-1", isRTL ? "text-right" : "")}>
                  <p className="text-xs font-bold">{apt.patientName}</p>
                  <p className="text-[10px] text-muted-foreground">{apt.type}</p>
                </div>
                <Badge variant="outline" className="text-[10px]">{apt.status}</Badge>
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
        <StatsCard title={isRTL ? "گزارش‌های جدید" : "New Reports"} value="6" icon={ClipboardList} trend={{ value: 2, isUp: true }} />
        <StatsCard title={isRTL ? "ساعات بالینی" : "Clinical Hours"} value="120" icon={Clock} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-none shadow-sm">
          <CardHeader className={cn("flex flex-row items-center justify-between", isRTL ? "flex-row-reverse" : "")}>
            <CardTitle>{t.upcomingAppointments}</CardTitle>
            <Link href="/appointments" className="text-xs text-primary hover:underline font-bold">{t.viewAll}</Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {appointments?.map((apt) => (
              <div key={apt.id} className={cn("flex items-center justify-between p-4 rounded-xl border hover:bg-muted/30 transition-colors", isRTL ? "flex-row-reverse" : "")}>
                <div className={cn("flex items-center gap-3", isRTL ? "flex-row-reverse" : "")}>
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={`https://picsum.photos/seed/${apt.id}/100/100`} />
                    <AvatarFallback>{apt.patientName?.[0]}</AvatarFallback>
                  </Avatar>
                  <div className={isRTL ? "text-right" : ""}>
                    <p className="font-bold text-sm">{apt.patientName}</p>
                    <p className="text-[10px] text-muted-foreground">{apt.appointmentDateTime ? new Date(apt.appointmentDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '09:00'}</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="text-primary font-bold text-xs">{isRTL ? "مشاهده پرونده" : "Open File"}</Button>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle>{isRTL ? "ترافیک بیماران" : "Patient Traffic"}</CardTitle>
          </CardHeader>
          <CardContent className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={patientTrafficData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} orientation={isRTL ? 'right' : 'left'} />
                <Tooltip />
                <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderNurseDashboard = () => (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard title={t.activeAdmissions} value={activeAdmissions?.length || '12'} icon={Bed} variant="primary" />
        <StatsCard title={isRTL ? "تخت‌های موجود" : "Free Beds"} value="24" icon={Home} />
        <StatsCard title={isRTL ? "پذیرش‌های جدید" : "Recent Admissions"} value="4" icon={UserPlus} />
        <StatsCard title={isRTL ? "آماده ترخیص" : "Discharges Ready"} value="2" icon={Activity} />
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8 border-none shadow-sm">
          <CardHeader>
            <CardTitle>{t.activeAdmissions}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b">
                  <tr className={isRTL ? "text-right" : "text-left"}>
                    <th className="p-4 font-medium">{t.patient}</th>
                    <th className="p-4 font-medium">{t.location}</th>
                    <th className="p-4 font-medium">{t.reason}</th>
                    <th className="p-4 font-medium">{t.status}</th>
                  </tr>
                </thead>
                <tbody>
                  {activeAdmissions?.map((adm) => (
                    <tr key={adm.id} className="border-b hover:bg-muted/20 transition-colors">
                      <td className="p-4 font-bold">{adm.patientName}</td>
                      <td className="p-4">{adm.wardNumber} / {adm.roomNumber}</td>
                      <td className="p-4 text-xs text-muted-foreground">{adm.reasonForAdmission}</td>
                      <td className="p-4"><Badge className="bg-emerald-500">{t.admitted}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
        <div className="lg:col-span-4 flex flex-col gap-6">
          <Card className="border-none shadow-sm">
            <CardHeader><CardTitle>{t.roomAvailability}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {roomAvailability.map((room, i) => (
                <div key={i} className={cn("flex items-center justify-between", isRTL ? "flex-row-reverse" : "")}>
                  <div className={cn("flex items-center gap-2", isRTL ? "flex-row-reverse" : "")}>
                    <div className={cn("p-2 rounded-lg bg-muted", room.color)}><room.icon className="h-4 w-4" /></div>
                    <span className="text-xs font-medium">{room.name}</span>
                  </div>
                  <span className="text-sm font-bold">{room.count}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );

  const renderLabTechDashboard = () => (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard title={t.pending} value={labRequests?.length || '8'} icon={FlaskConical} variant="primary" />
        <StatsCard title={isRTL ? "پردازش شده امروز" : "Processed Today"} value="24" icon={Activity} />
        <StatsCard title={isRTL ? "گزارش‌های فوری" : "Urgent Tests"} value="2" icon={Flame} />
        <StatsCard title={isRTL ? "زمان متوسط" : "Avg. TAT"} value="45m" icon={Clock} />
      </div>
      <Card className="border-none shadow-sm">
        <CardHeader className={cn("flex flex-row items-center justify-between", isRTL ? "flex-row-reverse" : "")}>
          <CardTitle>{t.testRequestQueue}</CardTitle>
          <Link href="/laboratory" className="text-xs text-primary font-bold hover:underline">{isRTL ? "مشاهده فید" : "Open Queue"}</Link>
        </CardHeader>
        <CardContent className="space-y-4">
          {labRequests?.map((req) => (
            <div key={req.id} className={cn("flex items-center justify-between p-4 rounded-xl border bg-card", isRTL ? "flex-row-reverse" : "")}>
              <div className={cn("flex items-center gap-4", isRTL ? "flex-row-reverse" : "")}>
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary"><FlaskConical className="h-5 w-5" /></div>
                <div className={isRTL ? "text-right" : ""}>
                  <p className="font-bold text-sm">{req.patientName}</p>
                  <div className={cn("flex gap-1 flex-wrap", isRTL ? "justify-end" : "")}>
                    {req.testNames?.map((test: string, i: number) => (
                      <Badge key={i} variant="secondary" className="text-[8px] h-4">{test}</Badge>
                    ))}
                  </div>
                </div>
              </div>
              <Button size="sm" className="font-bold text-xs">{t.process}</Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );

  const renderDashboardByRole = () => {
    switch (role) {
      case 'admin': return renderAdminDashboard();
      case 'doctor': return renderDoctorDashboard();
      case 'nurse': return renderNurseDashboard();
      case 'lab-technician': return renderLabTechDashboard();
      case 'receptionist':
        // Receptionists primarily use the admin-style view focused on patients and appointments
        return renderAdminDashboard();
      default: 
        return renderAdminDashboard(); // Fallback for generic staff
    }
  };

  return (
    <DashboardShell user={displayUser}>
      <div className="flex flex-col gap-6 md:gap-8">
        <div className={cn("flex flex-col gap-2", isRTL ? "text-right" : "")}>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight font-headline text-primary">
            {t.welcome}, {displayUser.name.split(' ')[0]}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isRTL ? `داشبورد ${t[role as keyof typeof t] || role} صحت‌مند` : `${displayUser.role.charAt(0).toUpperCase() + displayUser.role.slice(1)} Dashboard Workspace`}
          </p>
        </div>

        {renderDashboardByRole()}
      </div>
    </DashboardShell>
  );
}
