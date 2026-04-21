
"use client"

import React, { useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { StatsCard } from '@/components/dashboard/stats-card';
import { 
  Users, 
  Calendar, 
  Activity, 
  CreditCard, 
  Clock, 
  ArrowRight,
  UserCheck,
  Microscope,
  Pill,
  Loader2,
  CalendarCheck,
  Search
} from 'lucide-react';
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent, 
  CardDescription 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AIExplainerTool } from '@/components/ai-explainer-tool';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFirebase, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit, doc } from 'firebase/firestore';
import { useLanguage } from '@/components/language-context';

const revenueData = [
  { name: 'Mon', revenue: 4500 },
  { name: 'Tue', revenue: 5200 },
  { name: 'Wed', revenue: 4800 },
  { name: 'Thu', revenue: 6100 },
  { name: 'Fri', revenue: 5900 },
  { name: 'Sat', revenue: 3200 },
  { name: 'Sun', revenue: 2500 },
];

export default function Dashboard() {
  const { firestore, user, isUserLoading } = useFirebase();
  const { t, language } = useLanguage();
  const [activitySearch, setActivitySearch] = useState('');

  // Fetch full user profile for display and role verification
  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userProfile } = useDoc(userProfileRef);

  // Guard the queries with the user instance
  const patientsRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'patients');
  }, [firestore, user]);

  const doctorsRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'doctors');
  }, [firestore, user]);

  const appointmentsRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'appointments');
  }, [firestore, user]);

  const recentAppointmentsQuery = useMemoFirebase(() => {
    if (!appointmentsRef) return null;
    return query(appointmentsRef, orderBy('createdAt', 'desc'), limit(10));
  }, [appointmentsRef]);
  
  const { data: patients, isLoading: isLoadingPatients } = useCollection(patientsRef);
  const { data: doctors, isLoading: isLoadingDoctors } = useCollection(doctorsRef);
  const { data: appointments, isLoading: isLoadingAppointments } = useCollection(recentAppointmentsQuery);

  // Filter appointments for the local activity search
  const filteredAppointments = (appointments || []).filter(appt => 
    appt.patientName?.toLowerCase().includes(activitySearch.toLowerCase()) ||
    appt.doctorName?.toLowerCase().includes(activitySearch.toLowerCase())
  );

  // Mock current user display info
  const displayUser = {
    name: userProfile?.fullName || user?.displayName || user?.email?.split('@')[0] || "Staff User",
    role: (userProfile?.role as any) || "admin",
    avatar: `https://picsum.photos/seed/${user?.uid || 'admin'}/100/100`
  };

  if (isUserLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <DashboardShell user={displayUser}>
      <div className="flex flex-col gap-8">
        {/* Welcome Section */}
        <div className={`flex flex-col gap-2 md:flex-row md:items-center md:justify-between ${language === 'fa' ? 'md:flex-row-reverse' : ''}`}>
          <div className={language === 'fa' ? 'text-right' : ''}>
            <h1 className="text-3xl font-bold tracking-tight font-headline">{t.hospitalDashboard}</h1>
            <p className="text-muted-foreground">{t.realTimeOverview}</p>
          </div>
          <div className="flex gap-2">
            <Button className="bg-primary hover:bg-primary/90" asChild>
              <Link href="/appointments" className={language === 'fa' ? 'flex-row-reverse' : ''}>
                <Calendar className={`${language === 'fa' ? 'ml-2' : 'mr-2'} h-4 w-4`} /> {t.bookAppointment}
              </Link>
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatsCard 
            title={t.totalPatients} 
            value={isLoadingPatients ? "..." : (patients?.length || 0)} 
            icon={Users} 
            description={t.activeRecords}
          />
          <StatsCard 
            title={t.totalDoctors} 
            value={isLoadingDoctors ? "..." : (doctors?.length || 0)} 
            icon={Activity} 
            description={t.medicalStaffCount}
          />
          <StatsCard 
            title={t.appointments} 
            value={isLoadingAppointments ? "..." : (appointments?.length || 0)} 
            icon={CalendarCheck} 
            description={language === 'fa' ? 'تعداد کل نوبت‌ها' : 'Total scheduled visits'}
          />
          <StatsCard 
            title={language === 'fa' ? 'درآمد امروز' : "Today's Revenue"} 
            value={language === 'fa' ? '۱۲,۴۵۰ دلار' : "$12,450"} 
            icon={CreditCard} 
            trend={{ value: 4, isUp: true }}
            description={language === 'fa' ? 'پرداختی‌های پردازش شده' : 'Payments processed'}
          />
        </div>

        {/* Charts and Tables */}
        <div className="grid gap-6 lg:grid-cols-7">
          <Card className="lg:col-span-4">
            <CardHeader className={language === 'fa' ? 'text-right' : ''}>
              <CardTitle className="font-headline">{language === 'fa' ? 'خلاصه درآمد' : 'Revenue Summary'}</CardTitle>
              <CardDescription>{language === 'fa' ? 'روندهای درآمد روزانه برای هفته جاری.' : 'Daily revenue trends for the current week.'}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} orientation={language === 'fa' ? 'top' : 'bottom'} />
                    <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} orientation={language === 'fa' ? 'right' : 'left'} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                      cursor={{ fill: 'hsl(var(--muted))', opacity: 0.4 }}
                    />
                    <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader className={language === 'fa' ? 'text-right' : ''}>
              <CardTitle className="font-headline">{language === 'fa' ? 'دسترسی سریع' : 'Quick Actions'}</CardTitle>
              <CardDescription>{language === 'fa' ? 'وظایف رایج بر اساس نقش شما.' : 'Common tasks for your role.'}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Button variant="outline" className={`justify-between ${language === 'fa' ? 'flex-row-reverse' : ''}`} asChild>
                <Link href="/patients">
                  <span className={`flex items-center gap-3 ${language === 'fa' ? 'flex-row-reverse' : ''}`}>
                    <UserCheck className="h-5 w-5 text-primary" />
                    {language === 'fa' ? 'ثبت بیمار جدید' : 'Register New Patient'}
                  </span>
                  <ArrowRight className={`h-4 w-4 ${language === 'fa' ? 'rotate-180' : ''}`} />
                </Link>
              </Button>
              <Button variant="outline" className={`justify-between ${language === 'fa' ? 'flex-row-reverse' : ''}`} asChild>
                <Link href="/laboratory">
                  <span className={`flex items-center gap-3 ${language === 'fa' ? 'flex-row-reverse' : ''}`}>
                    <Microscope className="h-5 w-5 text-primary" />
                    {language === 'fa' ? 'مشاهده نتایج آزمایشگاه' : 'View Lab Results'}
                  </span>
                  <ArrowRight className={`h-4 w-4 ${language === 'fa' ? 'rotate-180' : ''}`} />
                </Link>
              </Button>
              <Button variant="outline" className={`justify-between ${language === 'fa' ? 'flex-row-reverse' : ''}`} asChild>
                <Link href="/pharmacy">
                  <span className={`flex items-center gap-3 ${language === 'fa' ? 'flex-row-reverse' : ''}`}>
                    <Pill className="h-5 w-5 text-primary" />
                    {language === 'fa' ? 'موجودی داروخانه' : 'Pharmacy Inventory'}
                  </span>
                  <ArrowRight className={`h-4 w-4 ${language === 'fa' ? 'rotate-180' : ''}`} />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Recent Appointments */}
        <Card>
          <CardHeader className={`flex flex-col md:flex-row md:items-center justify-between gap-4 ${language === 'fa' ? 'md:flex-row-reverse' : ''}`}>
            <div className={language === 'fa' ? 'text-right' : ''}>
              <CardTitle className="font-headline text-xl">{language === 'fa' ? 'فعالیت‌های اخیر' : 'Recent Activity'}</CardTitle>
              <CardDescription>{language === 'fa' ? 'نوبت‌های جدید ایجاد شده در کل بیمارستان.' : 'Newly created appointments across the hospital.'}</CardDescription>
            </div>
            <div className="relative w-full md:w-64">
              <Search className={`absolute ${language === 'fa' ? 'right-2.5' : 'left-2.5'} top-2.5 h-4 w-4 text-muted-foreground`} />
              <Input 
                placeholder={language === 'fa' ? 'جستجوی فعالیت...' : "Search activity..."} 
                className={`${language === 'fa' ? 'pr-8 text-right' : 'pl-8'} h-9`} 
                value={activitySearch}
                onChange={(e) => setActivitySearch(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className={language === 'fa' ? 'flex-row-reverse' : ''}>
                  <TableHead className={language === 'fa' ? 'text-right' : ''}>{language === 'fa' ? 'بیمار' : 'Patient'}</TableHead>
                  <TableHead className={language === 'fa' ? 'text-right' : ''}>{language === 'fa' ? 'پزشک' : 'Doctor'}</TableHead>
                  <TableHead className={language === 'fa' ? 'text-right' : ''}>{language === 'fa' ? 'زمان' : 'Time'}</TableHead>
                  <TableHead className={language === 'fa' ? 'text-right' : ''}>{language === 'fa' ? 'نوع' : 'Type'}</TableHead>
                  <TableHead className={language === 'fa' ? 'text-right' : ''}>{language === 'fa' ? 'وضعیت' : 'Status'}</TableHead>
                  <TableHead className={language === 'fa' ? 'text-left' : 'text-right'}>{language === 'fa' ? 'عملیات' : 'Action'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingAppointments ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                    </TableCell>
                  </TableRow>
                ) : filteredAppointments.length > 0 ? (
                  filteredAppointments.map((appt) => (
                    <TableRow key={appt.id} className={language === 'fa' ? 'flex-row-reverse' : ''}>
                      <TableCell className={`font-medium ${language === 'fa' ? 'text-right' : ''}`}>{appt.patientName}</TableCell>
                      <TableCell className={language === 'fa' ? 'text-right' : ''}>{appt.doctorName}</TableCell>
                      <TableCell className={language === 'fa' ? 'text-right' : ''}>
                        <div className={`flex items-center gap-2 ${language === 'fa' ? 'flex-row-reverse' : ''}`}>
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          {appt.appointmentDateTime ? new Date(appt.appointmentDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                        </div>
                      </TableCell>
                      <TableCell className={language === 'fa' ? 'text-right' : ''}>
                        <Badge variant="outline" className="text-[10px] font-normal">
                          {appt.type || (language === 'fa' ? 'چکاپ' : 'Checkup')}
                        </Badge>
                      </TableCell>
                      <TableCell className={language === 'fa' ? 'text-right' : ''}>
                        <Badge variant={appt.status === 'Confirmed' ? 'default' : appt.status === 'Pending' ? 'secondary' : 'outline'}>
                          {appt.status}
                        </Badge>
                      </TableCell>
                      <TableCell className={language === 'fa' ? 'text-left' : 'text-right'}>
                        <Button variant="ghost" size="sm" asChild>
                          <Link href="/appointments">{language === 'fa' ? 'جزئیات' : 'Details'}</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      {language === 'fa' ? 'فعالیتی یافت نشد.' : 'No activity found matching your search.'}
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
