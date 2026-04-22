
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
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Appointments</h1>
            <p className="text-muted-foreground">Manage doctor schedules and patient visits in real-time.</p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90">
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
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="patient" className="text-right">Patient</Label>
                    <Input 
                      id="patient" 
                      placeholder="Patient Name" 
                      className="col-span-3" 
                      required 
                      value={formData.patientName}
                      onChange={(e) => handleInputChange('patientName', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="doctor" className="text-right">Doctor</Label>
                    <Input 
                      id="doctor" 
                      placeholder="Dr. Name" 
                      className="col-span-3" 
                      required 
                      value={formData.doctorName}
                      onChange={(e) => handleInputChange('doctorName', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="time" className="text-right">Time</Label>
                    <Input 
                      id="time" 
                      type="time"
                      className="col-span-3" 
                      required 
                      value={formData.time}
                      onChange={(e) => handleInputChange('time', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="type" className="text-right">Type</Label>
                    <Select 
                      value={formData.type} 
                      onValueChange={(value) => handleInputChange('type', value)}
                    >
                      <SelectTrigger className="col-span-3">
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
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="reason" className="text-right">Reason</Label>
                    <Input 
                      id="reason" 
                      placeholder="Reason for visit" 
                      className="col-span-3" 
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
                <h4 className="text-sm font-semibold flex items-center gap-2 text-primary">
                  <CalendarDays className="h-4 w-4" /> Selected Date Stats
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-muted/50 p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-tight">Daily Total</p>
                    <p className="text-xl font-bold">{filteredAppointments.length}</p>
                  </div>
                  <div className="bg-primary/5 p-3 rounded-lg border border-primary/10">
                    <p className="text-xs text-primary font-medium uppercase tracking-tight">Active</p>
                    <p className="text-xl font-bold text-primary">
                      {filteredAppointments.filter(a => a.status === 'Confirmed').length}
                    </p>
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
                <Input 
                  placeholder="Search appointments by name..." 
                  className="pl-8 bg-card" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="outline" size="sm">
                <Filter className="mr-2 h-4 w-4" /> Filter
              </Button>
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xl font-headline">Schedule for {date?.toLocaleDateString() || 'Today'}</CardTitle>
                <CardDescription>Live data fetched from Firestore</CardDescription>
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
                    {isLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                          <p className="mt-2 text-xs text-muted-foreground">Syncing schedule...</p>
                        </TableCell>
                      </TableRow>
                    ) : filteredAppointments.length > 0 ? (
                      filteredAppointments.map((appt) => (
                        <TableRow key={appt.id} className="group">
                          <TableCell className="font-medium text-primary">
                            <div className="flex items-center gap-2">
                              <Clock className="h-3 w-3" />
                              {appt.appointmentDateTime ? new Date(appt.appointmentDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                            </div>
                          </TableCell>
                          <TableCell>{appt.patientName}</TableCell>
                          <TableCell className="text-muted-foreground">{appt.doctorName}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[10px] font-normal">
                              {appt.type || 'Checkup'}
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
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground italic">
                          No appointments found for this selection.
                        </TableCell>
                      </TableRow>
                    )}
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
