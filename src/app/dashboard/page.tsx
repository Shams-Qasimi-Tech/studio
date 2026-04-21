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
  Search,
  MoreVertical,
  ChevronRight,
  Bed,
  Home,
  UserPlus,
  Flame,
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell, RadialBarChart, RadialBar, Legend
} from 'recharts';
import { useFirebase, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit, doc } from 'firebase/firestore';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';

const caseData = [
  { name: 'Jan', positive: 4000, negative: 2400 },
  { name: 'Feb', positive: 3000, negative: 1398 },
  { name: 'Mar', positive: 2000, negative: 9800 },
  { name: 'Apr', positive: 2780, negative: 3908 },
  { name: 'May', positive: 1890, negative: 4800 },
  { name: 'Jun', positive: 2390, negative: 3800 },
];

const deptData = [
  { name: 'Cardiology', value: 60, fill: '#3B82F6' },
  { name: 'Neurology', value: 30, fill: '#F59E0B' },
  { name: 'Dermatology', value: 10, fill: '#3B82F6' },
];

const roomAvailability = [
  { name: 'General Ward', count: 56, icon: Bed, color: 'text-purple-500' },
  { name: 'Private Room', count: 45, icon: Home, color: 'text-blue-500' },
  { name: 'Semi-private', count: 32, icon: UserPlus, color: 'text-yellow-500' },
  { name: 'Emergency Room', count: 12, icon: Flame, color: 'text-red-500' },
  { name: 'ICU', count: 10, icon: Activity, color: 'text-green-500' },
];

export default function Dashboard() {
  const { firestore, user, isUserLoading } = useFirebase();
  const { t, language } = useLanguage();

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userProfile } = useDoc(userProfileRef);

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
    return query(appointmentsRef, orderBy('createdAt', 'desc'), limit(4));
  }, [appointmentsRef]);
  
  const { data: patients, isLoading: isLoadingPatients } = useCollection(patientsRef);
  const { data: doctors, isLoading: isLoadingDoctors } = useCollection(doctorsRef);
  const { data: appointments, isLoading: isLoadingAppointments } = useCollection(recentAppointmentsQuery);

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
        {/* Stats Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <StatsCard 
            title="Total Doctors" 
            value={isLoadingDoctors ? "..." : (doctors?.length || 40)} 
            icon={Stethoscope} 
            variant="primary"
            trend={{ value: 3.2, isUp: true, text: "3 Doctors joined this week" }}
          />
          <StatsCard 
            title="Total Patient" 
            value={isLoadingPatients ? "..." : (patients?.length || 14685)} 
            icon={Users} 
            trend={{ value: 1.3, isUp: true, text: "Up from past week" }}
          />
          <StatsCard 
            title="Total Transaction" 
            value="$89,000" 
            icon={CreditCard} 
            trend={{ value: 4.3, isUp: false, text: "Down from yesterday" }}
          />
          <StatsCard 
            title="Total Appointment" 
            value={isLoadingAppointments ? "..." : (appointments?.length || 1460)} 
            icon={CalendarCheck} 
            trend={{ value: 1.8, isUp: true, text: "Up from yesterday" }}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Appointment Section */}
          <Card className="lg:col-span-4 border-none shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-bold">Appointment</CardTitle>
              <Link href="/appointments" className="text-sm text-muted-foreground hover:text-primary">View all</Link>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoadingAppointments ? (
                <div className="flex justify-center p-4"><Loader2 className="h-6 w-6 animate-spin" /></div>
              ) : appointments?.map((appt, i) => (
                <div key={appt.id || i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={`https://picsum.photos/seed/${appt.id}/100/100`} />
                      <AvatarFallback>{appt.doctorName?.[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="text-sm font-bold">{appt.doctorName || 'Dr Mamun'}</span>
                      <span className="text-xs text-muted-foreground">{appt.type || 'Psychiatrist'}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-medium text-muted-foreground">Today</div>
                    <div className="text-sm font-bold">{appt.appointmentDateTime ? new Date(appt.appointmentDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '09:40'}</div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Room Availability */}
          <Card className="lg:col-span-4 border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-bold">Room Availability</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {roomAvailability.map((room, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn("p-2 rounded-lg bg-muted/50", room.color)}>
                      <room.icon className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-medium">{room.name}</span>
                  </div>
                  <span className="text-sm font-bold">{room.count}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Most Visited Dept */}
          <Card className="lg:col-span-4 border-none shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-bold">Most Visited Dept.</CardTitle>
              <Button variant="ghost" size="sm" className="text-xs">Details</Button>
            </CardHeader>
            <CardContent>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart innerRadius="30%" outerRadius="100%" data={deptData} startAngle={180} endAngle={0}>
                    <RadialBar background dataKey="value" cornerRadius={10} />
                    <Tooltip />
                  </RadialBarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {deptData.map((item, i) => (
                  <div key={i} className="flex flex-col items-center">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full" style={{ backgroundColor: item.fill }} />
                      <span className="text-[10px] font-bold">{item.value}%</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">{item.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Reported Cases */}
          <Card className="lg:col-span-6 border-none shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-bold">Reported Cases</CardTitle>
              <Badge variant="outline" className="text-[10px] bg-[#EEF2FF] text-blue-600 border-none px-4 h-8 rounded-lg flex items-center gap-2">
                Neurology <ChevronRight className="h-3 w-3 rotate-90" />
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={caseData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="positive" stroke="#3B82F6" strokeWidth={3} dot={false} />
                    <Line type="monotone" dataKey="negative" stroke="#F59E0B" strokeWidth={3} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Reports */}
          <Card className="lg:col-span-3 border-none shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-bold">Reports</CardTitle>
              <Link href="/reports" className="text-xs text-muted-foreground hover:text-primary">View all</Link>
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="space-y-2 p-3 rounded-xl bg-blue-50/50">
                  <div className="flex gap-3">
                    <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0">
                      <Activity className="h-4 w-4" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-semibold leading-tight">A shower broken in room number 135...</p>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground">1 minute ago</span>
                        <Link href="#" className="text-[10px] font-bold text-blue-600 flex items-center gap-1">
                          View Report <ArrowRight className="h-2 w-2" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Doctors List */}
          <Card className="lg:col-span-3 border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-bold">Doctors List</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoadingDoctors ? (
                <div className="flex justify-center"><Loader2 className="h-5 w-5 animate-spin" /></div>
              ) : doctors?.slice(0, 4).map((doc, i) => (
                <div key={doc.id || i} className="flex items-center justify-between group">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={`https://picsum.photos/seed/${doc.id}/100/100`} />
                      <AvatarFallback>{doc.fullName?.[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold">{doc.fullName || 'Dr Mamun'}</span>
                      <span className="text-[10px] text-muted-foreground">{doc.specialization || 'Psychiatrist'}</span>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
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
