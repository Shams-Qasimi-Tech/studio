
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
  ChevronRight,
  Loader2,
  CalendarDays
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
import { collection, serverTimestamp, query, where, orderBy, doc } from 'firebase/firestore';

export default function AppointmentsPage() {
  const { firestore, user } = useFirebase();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  // Fetch profile to avoid premature fetch
  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userProfile } = useDoc(userProfileRef);

  // Guard query with profile verification
  const appointmentsRef = useMemoFirebase(() => {
    if (!firestore || !user || !userProfile) return null;
    return collection(firestore, 'appointments');
  }, [firestore, user, userProfile]);

  const sortedAppointmentsQuery = useMemoFirebase(() => {
    if (!appointmentsRef) return null;
    return query(appointmentsRef, orderBy('appointmentDateTime', 'desc'));
  }, [appointmentsRef]);

  const { data: appointments, isLoading } = useCollection(sortedAppointmentsQuery);

  const [formData, setFormData] = useState({
    patientName: '',
    doctorName: '',
    time: '09:00',
    type: 'Checkup',
    reason: ''
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleBookAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appointmentsRef || !date) return;
    setIsSubmitting(true);

    const [hours, minutes] = formData.time.split(':');
    const appointmentDate = new Date(date);
    appointmentDate.setHours(parseInt(hours), parseInt(minutes));

    const newAppointment = {
      patientId: "demo-patient", 
      patientName: formData.patientName,
      doctorId: "demo-doctor", 
      doctorName: formData.doctorName,
      appointmentDateTime: appointmentDate.toISOString(),
      status: 'Confirmed',
      reasonForVisit: formData.reason,
      type: formData.type,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    addDocumentNonBlocking(appointmentsRef, newAppointment)
      .then(() => {
        setIsSubmitting(false);
        setIsDialogOpen(false);
        setFormData({
          patientName: '',
          doctorName: '',
          time: '09:00',
          type: 'Checkup',
          reason: ''
        });
        toast({
          title: "Appointment Booked",
          description: `Scheduled for ${formData.patientName} with ${formData.doctorName}.`,
        });
      });
  };

  const filteredAppointments = (appointments || []).filter(appt => 
    appt.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    appt.doctorName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardShell user={{ name: userProfile?.fullName || user?.email?.split('@')[0] || "Staff", role: userProfile?.role || "receptionist" }}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight font-headline">Appointments</h1>
            <p className="text-sm text-muted-foreground">Manage doctor schedules and patient visits in real-time.</p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full md:w-auto bg-primary hover:bg-primary/90">
                <Plus className="mr-2 h-4 w-4" /> Book Appointment
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <form onSubmit={handleBookAppointment}>
                <DialogHeader>
                  <DialogTitle className="font-headline">Book New Appointment</DialogTitle>
                  <DialogDescription>
                    Fill in the details to schedule a patient visit.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4">
                    <Label htmlFor="patient" className="sm:text-right">Patient</Label>
                    <Input 
                      id="patient" 
                      placeholder="Patient Name" 
                      className="sm:col-span-3" 
                      required 
                      value={formData.patientName}
                      onChange={(e) => handleInputChange('patientName', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4">
                    <Label htmlFor="doctor" className="sm:text-right">Doctor</Label>
                    <Input 
                      id="doctor" 
                      placeholder="Dr. Name" 
                      className="sm:col-span-3" 
                      required 
                      value={formData.doctorName}
                      onChange={(e) => handleInputChange('doctorName', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4">
                    <Label htmlFor="time" className="sm:text-right">Time</Label>
                    <Input 
                      id="time" 
                      type="time"
                      className="sm:col-span-3" 
                      required 
                      value={formData.time}
                      onChange={(e) => handleInputChange('time', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4">
                    <Label htmlFor="type" className="sm:text-right">Type</Label>
                    <Select 
                      value={formData.type} 
                      onValueChange={(value) => handleInputChange('type', value)}
                    >
                      <SelectTrigger className="sm:col-span-3">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Checkup">General Checkup</SelectItem>
                        <SelectItem value="Consultation">Specialist Consultation</SelectItem>
                        <SelectItem value="Lab Test">Laboratory Test</SelectItem>
                        <SelectItem value="Emergency">Emergency</SelectItem>
                        <SelectItem value="Follow-up">Follow-up</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4">
                    <Label htmlFor="reason" className="sm:text-right">Reason</Label>
                    <Input 
                      id="reason" 
                      placeholder="Reason for visit" 
                      className="sm:col-span-3" 
                      value={formData.reason}
                      onChange={(e) => handleInputChange('reason', e.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter className="flex-col sm:flex-row gap-2">
                  <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Booking...
                      </>
                    ) : (
                      "Confirm Booking"
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-6 grid-cols-1 lg:grid-cols-12">
          {/* Calendar Sidebar */}
          <Card className="lg:col-span-4 h-fit">
            <CardHeader>
              <CardTitle className="text-lg font-headline text-center lg:text-left">Select Date</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-center lg:block">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  className="rounded-md border shadow-sm w-full max-w-[320px] mx-auto lg:mx-0"
                />
              </div>
              <div className="mt-6 space-y-4">
                <h4 className="text-sm font-semibold flex items-center gap-2 text-primary">
                  <CalendarDays className="h-4 w-4" /> Selected Date Stats
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-muted/50 p-3 rounded-lg">
                    <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tight">Daily Total</p>
                    <p className="text-lg font-bold">{filteredAppointments.length}</p>
                  </div>
                  <div className="bg-primary/5 p-3 rounded-lg border border-primary/10">
                    <p className="text-[10px] text-primary font-medium uppercase tracking-tight">Active</p>
                    <p className="text-lg font-bold text-primary">
                      {filteredAppointments.filter(a => a.status === 'Confirmed').length}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Appointment List */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search appointments by name..." 
                  className="pl-8 bg-card h-10" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="outline" size="sm" className="h-10">
                <Filter className="mr-2 h-4 w-4" /> Filter
              </Button>
            </div>

            <Card className="overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg md:text-xl font-headline">Schedule for {date?.toLocaleDateString() || 'Today'}</CardTitle>
                <CardDescription className="text-xs">Live data fetched from Firestore</CardDescription>
              </CardHeader>
              <CardContent className="p-0 sm:p-6">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-muted/50 sm:bg-transparent">
                      <TableRow>
                        <TableHead className="whitespace-nowrap">Time</TableHead>
                        <TableHead className="whitespace-nowrap">Patient</TableHead>
                        <TableHead className="whitespace-nowrap hidden sm:table-cell">Doctor</TableHead>
                        <TableHead className="whitespace-nowrap hidden md:table-cell">Type</TableHead>
                        <TableHead className="whitespace-nowrap">Status</TableHead>
                        <TableHead className="text-right"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoading ? (
                        <TableRow>
                          <TableCell colSpan={6} className="h-24 text-center">
                            <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                            <p className="mt-2 text-xs text-muted-foreground">Syncing schedule...</p>
                          </TableCell>
                        </TableRow>
                      ) : filteredAppointments.length > 0 ? (
                        filteredAppointments.map((appt) => (
                          <TableRow key={appt.id} className="group hover:bg-muted/30 transition-colors">
                            <TableCell className="font-medium text-primary py-4">
                              <div className="flex items-center gap-2 whitespace-nowrap">
                                <Clock className="h-3 w-3" />
                                <span className="text-xs sm:text-sm">
                                  {appt.appointmentDateTime ? new Date(appt.appointmentDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="py-4">
                              <div className="flex flex-col">
                                <span className="text-sm font-semibold sm:font-medium">{appt.patientName}</span>
                                <span className="text-[10px] text-muted-foreground sm:hidden">{appt.doctorName}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground hidden sm:table-cell py-4">
                              <span className="text-sm">{appt.doctorName}</span>
                            </TableCell>
                            <TableCell className="hidden md:table-cell py-4">
                              <Badge variant="outline" className="text-[10px] font-normal whitespace-nowrap">
                                {appt.type || 'Checkup'}
                              </Badge>
                            </TableCell>
                            <TableCell className="py-4">
                              <Badge 
                                className="rounded-sm px-1.5 py-0 h-5 text-[10px]"
                                variant={
                                  appt.status === 'Confirmed' ? 'default' : 
                                  appt.status === 'Pending' ? 'secondary' : 
                                  'outline'
                                }
                              >
                                {appt.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right py-4">
                              <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={6} className="h-32 text-center text-muted-foreground italic">
                            No appointments found for this selection.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
