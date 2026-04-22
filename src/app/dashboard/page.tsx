
"use client"

import React, { useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { StatsCard } from '@/components/dashboard/stats-card';
import { 
  Users, 
  Activity, 
  CreditCard, 
  ArrowRight,
  Loader2,
  CalendarCheck,
  ChevronRight,
  Bed,
  Home,
  UserPlus,
  Flame,
  Stethoscope,
  MoreVertical,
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
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, RadialBarChart, RadialBar
} from 'recharts';
import { useFirebase, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit, doc } from 'firebase/firestore';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';

const caseData = [
  { name: 'Jan', positive: 4000, negative: 2400 },
  { name: 'Feb', positive: 3000, negative: 1398 },
  { name: 'Mar', positive: 2000, negative: 9800 },
  { name: 'Apr', positive: 2780, negative: 3908 },
  { name: 'May', positive: 1890, negative: 4800 },
  { name: 'Jun', positive: 2390, negative: 3800 },
];

const deptData = [
  { name: 'Cardiology', value: 60, fill: '#2ECC71' },
  { name: 'Neurology', value: 30, fill: '#F59E0B' },
  { name: 'Dermatology', value: 10, fill: '#2ECC71' },
];

const roomAvailability = [
  { name: 'General Ward', count: 56, icon: Bed, color: 'text-purple-500' },
  { name: 'Private Room', count: 45, icon: Home, color: 'text-emerald-500' },
  { name: 'Semi-private', count: 32, icon: UserPlus, color: 'text-yellow-500' },
  { name: 'Emergency Room', count: 12, icon: Flame, color: 'text-red-500' },
  { name: 'ICU', count: 10, icon: Activity, color: 'text-green-500' },
];

export default function Dashboard() {
  const { firestore, user, isUserLoading } = useFirebase();
  const { t } = useLanguage();
  const [activitySearch, setActivitySearch] = useState('');

  // Fetch user profile first to ensure security rules see the staff status
  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userProfile, isLoading: isLoadingProfile } = useDoc(userProfileRef);

  const patientsRef = useMemoFirebase(() => {
    // Only return ref if profile is loaded to avoid immediate permission errors
    if (!firestore || !user || !userProfile) return null;
    return collection(firestore, 'patients');
  }, [firestore, user, userProfile]);

  const doctorsRef = useMemoFirebase(() => {
    if (!firestore || !user || !userProfile) return null;
    return collection(firestore, 'doctors');
  }, [firestore, user, userProfile]);

  const appointmentsRef = useMemoFirebase(() => {
    if (!firestore || !user || !userProfile) return null;
    return collection(firestore, 'appointments');
  }, [firestore, user, userProfile]);

  const recentAppointmentsQuery = useMemoFirebase(() => {
    if (!appointmentsRef) return null;
    return query(appointmentsRef, orderBy('createdAt', 'desc'), limit(10));
  }, [appointmentsRef]);
  
  const { data: patients, isLoading: isLoadingPatients } = useCollection(patientsRef);
  const { data: doctors, isLoading: isLoadingDoctors } = useCollection(doctorsRef);
  const { data: appointments, isLoading: isLoadingAppointments } = useCollection(recentAppointmentsQuery);

  const filteredAppointments = activitySearch 
    ? (appointments || []).filter(a => a.doctorName?.toLowerCase().includes(activitySearch.toLowerCase()) || a.patientName?.toLowerCase().includes(activitySearch.toLowerCase()))
    : (appointments || []).slice(0, 4);

  const displayUser = {
    name: userProfile?.fullName || user?.displayName || user?.email?.split('@')[0] || "Staff User",
    role: (userProfile?.role as any) || "admin",
    avatar: `https://picsum.photos/seed/${user?.uid || 'admin'}/100/100`
  };

  if (isUserLoading || isLoadingProfile) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Synchronizing clinical profile...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell user={displayUser}>
      <div className="flex flex-col gap-6 md:gap-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight font-headline text-primary">
            {t.welcome}, {displayUser.name.split(' ')[0]}
          </h1>
          <p className="text-sm text-muted-foreground">{t.realTimeOverview}</p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatsCard 
            title={t.totalDoctors} 
            value={isLoadingDoctors ? "..." : (doctors?.length || 40)} 
            icon={Stethoscope} 
            variant="primary"
            trend={{ value: 3.2, isUp: true, text: "New staff this week" }}
          />
          <StatsCard 
            title={t.totalPatients} 
            value={isLoadingPatients ? "..." : (patients?.length || 14685)} 
            icon={Users} 
            trend={{ value: 1.3, isUp: true, text: "Up from past week" }}
          />
          <StatsCard 
            title="Revenue" 
            value="$89.4k" 
            icon={CreditCard} 
            trend={{ value: 4.3, isUp: false, text: "Down from yesterday" }}
          />
          <StatsCard 
            title="Appointments" 
            value={isLoadingAppointments ? "..." : (appointments?.length || 1460)} 
            icon={CalendarCheck} 
            trend={{ value: 1.8, isUp: true, text: "Daily increase" }}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Appointment Section */}
          <Card className="lg:col-span-4 border-none shadow-sm h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-bold">Recent Activity</CardTitle>
              <Link href="/appointments" className="text-xs text-primary font-semibold hover:underline">View all</Link>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="relative mb-2">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Filter activity..." 
                  className="pl-8 h-9 text-xs" 
                  value={activitySearch}
                  onChange={(e) => setActivitySearch(e.target.value)}
                />
              </div>
              <div className="space-y-4">
                {isLoadingAppointments ? (
                  <div className="flex justify-center p-4"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
                ) : filteredAppointments.length > 0 ? filteredAppointments.map((appt, i) => (
                  <div key={appt.id || i} className="flex items-center justify-between group">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10 border">
                        <AvatarImage src={`https://picsum.photos/seed/${appt.id}/100/100`} />
                        <AvatarFallback>{appt.doctorName?.[0] || 'D'}</AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col text-start">
                        <span className="text-sm font-bold group-hover:text-primary transition-colors">{appt.doctorName || 'Staff Physician'}</span>
                        <span className="text-[10px] text-muted-foreground font-medium">{appt.type || 'Consultation'}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-bold text-muted-foreground uppercase">{appt.appointmentDateTime ? new Date(appt.appointmentDateTime).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'Today'}</div>
                      <div className="text-xs font-bold">{appt.appointmentDateTime ? new Date(appt.appointmentDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '09:40'}</div>
                    </div>
                  </div>
                )) : (
                  <div className="p-4 text-center text-xs text-muted-foreground">No matching activity</div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Room Availability */}
          <Card className="lg:col-span-4 border-none shadow-sm h-full">
            <CardHeader>
              <CardTitle className="text-lg font-bold">Room Availability</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {roomAvailability.map((room, i) => (
                <div key={i} className="flex items-center justify-between p-2 rounded-xl hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={cn("p-2.5 rounded-xl bg-white shadow-sm", room.color)}>
                      <room.icon className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-semibold">{room.name}</span>
                  </div>
                  <Badge variant="secondary" className="font-bold rounded-lg">{room.count}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Most Visited Dept */}
          <Card className="lg:col-span-4 border-none shadow-sm h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-0">
              <CardTitle className="text-lg font-bold">Dept. Distribution</CardTitle>
              <Button variant="ghost" size="sm" className="text-xs font-bold text-primary">Details</Button>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart innerRadius="30%" outerRadius="100%" data={deptData} startAngle={180} endAngle={0}>
                    <RadialBar background dataKey="value" cornerRadius={10} />
                    <Tooltip />
                  </RadialBarChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {deptData.map((item, i) => (
                  <div key={i} className="flex flex-col items-center p-2 rounded-xl bg-muted/20">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full" style={{ backgroundColor: item.fill }} />
                      <span className="text-[10px] font-bold">{item.value}%</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground font-medium truncate w-full text-center">{item.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Reported Cases */}
          <Card className="lg:col-span-6 xl:col-span-8 border-none shadow-sm h-full">
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <CardTitle className="text-lg font-bold">Reported Cases Trends</CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] bg-primary/5 text-primary border-primary/20 px-3 h-8 rounded-lg flex items-center gap-2 cursor-pointer">
                  Neurology <ChevronRight className="h-3 w-3 rotate-90" />
                </Badge>
                <Badge variant="outline" className="text-[10px] hidden sm:flex px-3 h-8 rounded-lg items-center gap-2 cursor-pointer">
                  Monthly <ChevronRight className="h-3 w-3 rotate-90" />
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[250px] md:h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={caseData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600 }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600 }} dx={-10} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Line type="monotone" dataKey="positive" stroke="#2ECC71" strokeWidth={3} dot={{ r: 4, fill: '#2ECC71', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                    <Line type="monotone" dataKey="negative" stroke="#F59E0B" strokeWidth={3} dot={{ r: 4, fill: '#F59E0B', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Doctors List */}
          <Card className="lg:col-span-6 xl:col-span-4 border-none shadow-sm h-full">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-bold">Medical Staff</CardTitle>
              <Link href="/doctors" className="text-xs text-primary font-semibold hover:underline">Directory</Link>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoadingDoctors ? (
                <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
              ) : doctors?.slice(0, 5).map((doc, i) => (
                <div key={doc.id || i} className="flex items-center justify-between group p-2 rounded-xl hover:bg-muted/30 transition-all">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                      <AvatarImage src={`https://picsum.photos/seed/${doc.id}/100/100`} />
                      <AvatarFallback>{doc.fullName?.[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col text-start">
                      <span className="text-xs font-bold group-hover:text-primary transition-colors">{doc.fullName || 'Dr Mamun'}</span>
                      <span className="text-[10px] text-muted-foreground font-medium">{doc.specialization || 'Psychiatrist'}</span>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
