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
  Clock, 
  Plus, 
  Filter, 
  Search,
  MoreVertical,
  Loader2,
  CalendarDays,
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
import { UserRole } from '@/lib/constants';
import { cn } from '@/lib/utils';

export default function AppointmentsPage() {
  const { firestore, user } = useFirebase();
  const { t, language } = useLanguage();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const isRTL = language === 'fa';

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user?.uid]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  const role = userProfile?.role as UserRole | undefined;

  // Guard query with staff roles
  const appointmentsRef = useMemoFirebase(() => {
    if (!firestore || !user || !role) return null;
    const staffRoles = ['admin', 'doctor', 'receptionist'];
    if (!staffRoles.includes(role)) return null;
    return collection(firestore, 'appointments');
  }, [firestore, user?.uid, role]);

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
      doctorId: user?.uid || "demo-doctor", 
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
          title: language === 'fa' ? "نوبت رزرو شد" : "Appointment Booked",
          description: language === 'fa' ? `نوبت برای ${formData.patientName} با موفقیت ثبت شد.` : `Scheduled for ${formData.patientName} successfully.`,
        });
      });
  };

  const filteredAppointments = (appointments || []).filter(appt => 
    appt.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    appt.doctorName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isProfileLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!role || !['admin', 'doctor', 'receptionist'].includes(role)) {
    return (
      <DashboardShell user={{ name: userProfile?.fullName || "Patient", role: role || 'patient' }}>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <ShieldAlert className="h-12 w-12 text-destructive" />
          <h1 className="text-xl font-bold">{isRTL ? "عدم دسترسی" : "Access Denied"}</h1>
          <p className="text-muted-foreground text-center max-w-xs">
            {isRTL 
              ? "شما اجازه دسترسی به تقویم نوبت‌ها را ندارید." 
              : "You do not have permission to access the central appointments calendar."}
          </p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell user={{ name: userProfile?.fullName || "Staff", role: role }}>
      <div className="flex flex-col gap-6">
        <div className={cn("flex flex-col gap-4 md:flex-row md:items-center md:justify-between", isRTL ? 'md:flex-row-reverse' : '')}>
          <div className={isRTL ? 'text-right' : ''}>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight font-headline">{t.appointments}</h1>
            <p className="text-sm text-muted-foreground">{t.manageSchedules}</p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full md:w-auto bg-primary hover:bg-primary/90">
                <Plus className={cn(isRTL ? 'ml-2' : 'mr-2', "h-4 w-4")} /> {t.bookNewAppointment}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <form onSubmit={handleBookAppointment}>
                <DialogHeader className={isRTL ? 'text-right' : ''}>
                  <DialogTitle className="font-headline">{t.bookNewAppointment}</DialogTitle>
                  <DialogDescription>
                    {t.fillDetailsToSchedule}
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className={cn("grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4", isRTL ? 'flex-row-reverse' : '')}>
                    <Label htmlFor="patient" className={cn(isRTL ? 'sm:text-left' : 'sm:text-right')}>{t.patient}</Label>
                    <Input id="patient" required value={formData.patientName} onChange={(e) => handleInputChange('patientName', e.target.value)} className="sm:col-span-3" />
                  </div>
                  <div className={cn("grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4", isRTL ? 'flex-row-reverse' : '')}>
                    <Label htmlFor="doctor" className={cn(isRTL ? 'sm:text-left' : 'sm:text-right')}>{t.doctor}</Label>
                    <Input id="doctor" required value={formData.doctorName} onChange={(e) => handleInputChange('doctorName', e.target.value)} className="sm:col-span-3" />
                  </div>
                  <div className={cn("grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4", isRTL ? 'flex-row-reverse' : '')}>
                    <Label htmlFor="time" className={cn(isRTL ? 'sm:text-left' : 'sm:text-right')}>{t.time}</Label>
                    <Input id="time" type="time" required value={formData.time} onChange={(e) => handleInputChange('time', e.target.value)} className="sm:col-span-3" />
                  </div>
                  <div className={cn("grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4", isRTL ? 'flex-row-reverse' : '')}>
                    <Label htmlFor="type" className={cn(isRTL ? 'sm:text-left' : 'sm:text-right')}>{t.type}</Label>
                    <Select value={formData.type} onValueChange={(v) => handleInputChange('type', v)}>
                      <SelectTrigger className="sm:col-span-3">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Checkup">{t.checkup}</SelectItem>
                        <SelectItem value="Consultation">{t.consultation}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter className={cn("flex-col sm:flex-row gap-2", isRTL ? 'sm:flex-row-reverse' : '')}>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>{t.cancel}</Button>
                  <Button type="submit" disabled={isSubmitting}>{isSubmitting ? t.booking : t.confirmBooking}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className={cn("grid gap-6 grid-cols-1 lg:grid-cols-12", isRTL ? 'lg:flex-row-reverse' : '')}>
          <Card className="lg:col-span-4 h-fit">
            <CardHeader><CardTitle className="text-lg font-headline">{t.selectDate}</CardTitle></CardHeader>
            <CardContent>
              <Calendar mode="single" selected={date} onSelect={setDate} className="rounded-md border shadow-sm mx-auto" />
              <div className="mt-6 space-y-4">
                <h4 className={cn("text-sm font-semibold flex items-center gap-2 text-primary", isRTL ? 'flex-row-reverse' : '')}>
                  <CalendarDays className="h-4 w-4" /> {t.selectedDateStats}
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-muted/50 p-3 rounded-lg text-center">
                    <p className="text-[10px] uppercase font-bold text-muted-foreground">{t.dailyTotal}</p>
                    <p className="text-lg font-bold">{filteredAppointments.length}</p>
                  </div>
                  <div className="bg-primary/5 p-3 rounded-lg text-center border border-primary/10">
                    <p className="text-[10px] uppercase font-bold text-primary">{t.active}</p>
                    <p className="text-lg font-bold text-primary">
                      {filteredAppointments.filter(a => a.status === 'Confirmed').length}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-center", isRTL ? 'sm:flex-row-reverse' : '')}>
              <div className="relative flex-1">
                <Search className={cn("absolute top-2.5 h-4 w-4 text-muted-foreground", isRTL ? "right-2.5" : "left-2.5")} />
                <Input 
                  placeholder={t.searchAppointments} 
                  className={cn(isRTL ? 'pr-8 text-right' : 'pl-8', "bg-card h-10")}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="outline" size="sm" className="h-10">
                <Filter className={cn(isRTL ? 'ml-2' : 'mr-2', "h-4 w-4")} /> {t.filter}
              </Button>
            </div>

            <Card className="overflow-hidden">
              <CardHeader className={isRTL ? 'text-right' : ''}>
                <CardTitle className="text-lg font-headline">{t.scheduleFor} {date?.toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US')}</CardTitle>
                <CardDescription className="text-xs">{t.liveDataFetched}</CardDescription>
              </CardHeader>
              <CardContent className="p-0 sm:p-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className={isRTL ? 'text-right' : ''}>{t.time}</TableHead>
                      <TableHead className={isRTL ? 'text-right' : ''}>{t.patient}</TableHead>
                      <TableHead className={cn("hidden sm:table-cell", isRTL ? 'text-right' : '')}>{t.doctor}</TableHead>
                      <TableHead className={isRTL ? 'text-right' : ''}>{t.status}</TableHead>
                      <TableHead className={isRTL ? 'text-left' : 'text-right'}></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow><TableCell colSpan={5} className="h-24 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" /></TableCell></TableRow>
                    ) : filteredAppointments.length > 0 ? (
                      filteredAppointments.map((appt) => (
                        <TableRow key={appt.id} className="group hover:bg-muted/30">
                          <TableCell className={cn(isRTL ? 'text-right' : '', "py-4")}>
                            <div className={cn("flex items-center gap-2", isRTL ? 'flex-row-reverse' : '')}>
                              <Clock className="h-3 w-3" />
                              <span className="text-xs">
                                {appt.appointmentDateTime ? new Date(appt.appointmentDateTime).toLocaleTimeString(language === 'fa' ? 'fa-IR' : 'en-US', { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className={cn(isRTL ? 'text-right' : '', "py-4 font-semibold")}>{appt.patientName}</TableCell>
                          <TableCell className={cn("hidden sm:table-cell py-4", isRTL ? 'text-right' : '')}>{appt.doctorName}</TableCell>
                          <TableCell className={isRTL ? 'text-right' : ''}>
                            <Badge variant={appt.status === 'Confirmed' ? 'default' : 'secondary'}>
                              {t[appt.status?.toLowerCase() as keyof typeof t] || appt.status}
                            </Badge>
                          </TableCell>
                          <TableCell className={isRTL ? 'text-left' : 'text-right'}>
                            <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100"><MoreVertical className="h-4 w-4" /></Button>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow><TableCell colSpan={5} className="h-32 text-center text-muted-foreground italic">{t.noAppointmentsFound}</TableCell></TableRow>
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
