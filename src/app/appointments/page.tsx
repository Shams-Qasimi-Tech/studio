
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
import { Calendar } from '@/components/ui/calendar';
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
  Calendar as CalendarIcon, 
  Clock, 
  Plus, 
  Filter, 
  Search,
  MoreVertical,
  ChevronRight
} from 'lucide-react';
import { Input } from '@/components/ui/input';

const appointmentData = [
  { id: '1', patient: 'Sarah Johnson', doctor: 'Dr. Michael Chen', time: '09:00 AM', date: '2023-10-24', status: 'Confirmed', type: 'Checkup' },
  { id: '2', patient: 'Robert Wilson', doctor: 'Dr. Sarah Smith', time: '10:30 AM', date: '2023-10-24', status: 'Pending', type: 'Consultation' },
  { id: '3', patient: 'Emma Davis', doctor: 'Dr. Michael Chen', time: '11:15 AM', date: '2023-10-24', status: 'Confirmed', type: 'Lab Test' },
  { id: '4', patient: 'James Miller', doctor: 'Dr. Linda Brown', time: '02:00 PM', date: '2023-10-24', status: 'Completed', type: 'Emergency' },
  { id: '5', patient: 'Michael Thompson', doctor: 'Dr. Robert Gray', time: '03:30 PM', date: '2023-10-24', status: 'Confirmed', type: 'Follow-up' },
];

export default function AppointmentsPage() {
  const [date, setDate] = useState<Date | undefined>(new Date());

  return (
    <DashboardShell user={{ name: "Staff User", role: "receptionist" }}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Appointments</h1>
            <p className="text-muted-foreground">Manage doctor schedules and patient visits.</p>
          </div>
          <Button className="bg-primary hover:bg-primary/90">
            <Plus className="mr-2 h-4 w-4" /> Book Appointment
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Calendar Sidebar */}
          <Card className="lg:col-span-4 h-fit">
            <CardHeader>
              <CardTitle className="text-lg font-headline">Select Date</CardTitle>
            </CardHeader>
            <CardContent>
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                className="rounded-md border shadow-sm w-full flex justify-center"
              />
              <div className="mt-6 space-y-4">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" /> Today's Stats
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-muted/50 p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-tight">Total</p>
                    <p className="text-xl font-bold">12</p>
                  </div>
                  <div className="bg-primary/5 p-3 rounded-lg border border-primary/10">
                    <p className="text-xs text-primary font-medium uppercase tracking-tight">Pending</p>
                    <p className="text-xl font-bold text-primary">3</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Appointment List */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search appointments..." className="pl-8 bg-card" />
              </div>
              <Button variant="outline" size="sm">
                <Filter className="mr-2 h-4 w-4" /> Filter
              </Button>
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xl font-headline">Schedule for {date?.toLocaleDateString() || 'Today'}</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Time</TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead>Doctor</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {appointmentData.map((appt) => (
                      <TableRow key={appt.id} className="group">
                        <TableCell className="font-medium text-primary">
                          <div className="flex items-center gap-2">
                            <Clock className="h-3 w-3" />
                            {appt.time}
                          </div>
                        </TableCell>
                        <TableCell>{appt.patient}</TableCell>
                        <TableCell className="text-muted-foreground">{appt.doctor}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[10px] font-normal">
                            {appt.type}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge 
                            className="rounded-sm px-2 py-0"
                            variant={
                              appt.status === 'Confirmed' ? 'default' : 
                              appt.status === 'Pending' ? 'secondary' : 
                              'outline'
                            }
                          >
                            {appt.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
