
"use client"

import React from 'react';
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
  Bed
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
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const revenueData = [
  { name: 'Mon', revenue: 4500 },
  { name: 'Tue', revenue: 5200 },
  { name: 'Wed', revenue: 4800 },
  { name: 'Thu', revenue: 6100 },
  { name: 'Fri', revenue: 5900 },
  { name: 'Sat', revenue: 3200 },
  { name: 'Sun', revenue: 2500 },
];

const appointments = [
  { id: '1', patient: 'Sarah Johnson', doctor: 'Dr. Michael Chen', time: '09:00 AM', status: 'Confirmed', type: 'Checkup' },
  { id: '2', patient: 'Robert Wilson', doctor: 'Dr. Sarah Smith', time: '10:30 AM', status: 'Pending', type: 'Consultation' },
  { id: '3', patient: 'Emma Davis', doctor: 'Dr. Michael Chen', time: '11:15 AM', status: 'Confirmed', type: 'Lab Test' },
  { id: '4', patient: 'James Miller', doctor: 'Dr. Linda Brown', time: '02:00 PM', status: 'Completed', type: 'Emergency' },
];

export default function Dashboard() {
  // Mock current user for demonstration
  const currentUser = {
    name: "Administrator",
    role: "admin" as const,
    avatar: "https://picsum.photos/seed/admin/100/100"
  };

  return (
    <DashboardShell user={currentUser}>
      <div className="flex flex-col gap-8">
        {/* Welcome Section */}
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Hospital Dashboard</h1>
            <p className="text-muted-foreground">Overview of hospital operations for today, Oct 24, 2023.</p>
          </div>
          <div className="flex gap-2">
            <Button className="bg-primary hover:bg-primary/90" asChild>
              <Link href="/appointments">
                <Calendar className="mr-2 h-4 w-4" /> New Appointment
              </Link>
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatsCard 
            title="Total Patients" 
            value="2,482" 
            icon={Users} 
            trend={{ value: 12, isUp: true }}
            description="Active patient records"
          />
          <StatsCard 
            title="Appointments" 
            value="42" 
            icon={Calendar} 
            description="Scheduled for today"
          />
          <StatsCard 
            title="Admitted" 
            value="18" 
            icon={Bed} 
            description="IPD Patients currently"
          />
          <StatsCard 
            title="Today's Revenue" 
            value="$12,450" 
            icon={CreditCard} 
            trend={{ value: 4, isUp: true }}
            description="Payments processed"
          />
        </div>

        {/* Charts and Tables */}
        <div className="grid gap-6 lg:grid-cols-7">
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle className="font-headline">Revenue Summary</CardTitle>
              <CardDescription>Daily revenue trends for the current week.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} />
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
            <CardHeader>
              <CardTitle className="font-headline">Quick Actions</CardTitle>
              <CardDescription>Common tasks for your role.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Button variant="outline" className="justify-between" asChild>
                <Link href="/patients">
                  <span className="flex items-center gap-3">
                    <UserCheck className="h-5 w-5 text-primary" />
                    Register New Patient
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" className="justify-between" asChild>
                <Link href="/laboratory">
                  <span className="flex items-center gap-3">
                    <Microscope className="h-5 w-5 text-primary" />
                    View Lab Results
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" className="justify-between" asChild>
                <Link href="/pharmacy">
                  <span className="flex items-center gap-3">
                    <Pill className="h-5 w-5 text-primary" />
                    Pharmacy Inventory
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <div className="mt-4 p-4 rounded-lg bg-primary/5 border border-primary/10">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-semibold text-primary flex items-center gap-2">
                    <Activity className="h-4 w-4" /> Medical Term Explainer
                  </h4>
                </div>
                <p className="text-xs text-muted-foreground mb-3">
                  Having trouble explaining jargon to patients? Use our AI assistant.
                </p>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-[10px]">Tachycardia</Badge>
                  <AIExplainerTool term="Tachycardia" inline />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Appointments */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="font-headline text-xl">Today's Appointments</CardTitle>
              <CardDescription>List of scheduled appointments for all doctors.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/appointments">View All</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments.map((appt) => (
                  <TableRow key={appt.id}>
                    <TableCell className="font-medium">{appt.patient}</TableCell>
                    <TableCell>{appt.doctor}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        {appt.time}
                      </div>
                    </TableCell>
                    <TableCell>{appt.type}</TableCell>
                    <TableCell>
                      <Badge variant={appt.status === 'Confirmed' ? 'default' : appt.status === 'Pending' ? 'secondary' : 'outline'}>
                        {appt.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link href="/appointments">Details</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
