"use client"

import React, { useState, useMemo } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
  Loader2, 
  Calendar,
  User,
  AlertCircle,
  XCircle,
  CalendarCheck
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
import { useFirebase, useCollection, useDoc, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp, query, where, doc } from 'firebase/firestore';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';

export default function MyAppointmentsPage() {
  const { firestore, user } = useFirebase();
  const { t, language } = useLanguage();
  const { toast } = useToast();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRTL = language === 'fa';

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user?.uid]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  // Fetch only this patient's appointments
  const appointmentsQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return query(
      collection(firestore, 'appointments'),
      where('patientId', '==', user.uid)
    );
  }, [firestore, user?.uid]);

  const { data: rawAppointments, isLoading } = useCollection(appointmentsQuery);

  // Client-side sort to avoid index requirements
  const appointments = useMemo(() => {
    if (!rawAppointments) return [];
    return [...rawAppointments].sort((a, b) => 
      new Date(b.appointmentDateTime || 0).getTime() - new Date(a.appointmentDateTime || 0).getTime()
    );
  }, [rawAppointments]);

  // Fetch doctors list for booking
  const doctorsRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'doctors');
  }, [firestore]);
  const { data: doctors } = useCollection(doctorsRef);

  const [formData, setFormData] = useState({
    doctorId: '',
    date: '',
    time: '09:00',
    type: 'Checkup',
    reason: ''
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleBookAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !user || !formData.doctorId) return;
    setIsSubmitting(true);

    const selectedDoctor = doctors?.find(d => d.id === formData.doctorId);
    const appointmentDate = new Date(`${formData.date}T${formData.time}`);

    const newAppointment = {
      patientId: user.uid,
      patientName: userProfile?.fullName || user.email?.split('@')[0] || "Patient",
      doctorId: formData.doctorId,
      doctorName: selectedDoctor?.fullName || "Specialist",
      appointmentDateTime: appointmentDate.toISOString(),
      status: 'Confirmed',
      reasonForVisit: formData.reason,
      type: formData.type,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    addDocumentNonBlocking(collection(firestore, 'appointments'), newAppointment)
      .then(() => {
        setIsSubmitting(false);
        setIsDialogOpen(false);
        setFormData({
          doctorId: '',
          date: '',
          time: '09:00',
          type: 'Checkup',
          reason: ''
        });
        toast({
          title: t.confirmed || (isRTL ? "تأیید شد" : "Confirmed"),
          description: isRTL ? "نوبت شما با موفقیت رزرو شد." : "Your appointment has been successfully booked.",
        });
      });
  };

  const handleCancelAppointment = (id: string) => {
    if (!firestore) return;
    const apptRef = doc(firestore, 'appointments', id);
    updateDocumentNonBlocking(apptRef, { 
      status: 'Cancelled',
      updatedAt: serverTimestamp() 
    });
    toast({
      title: isRTL ? "لغو شد" : "Cancelled",
      description: isRTL ? "نوبت شما لغو گردید." : "Your appointment has been cancelled.",
    });
  };

  if (isProfileLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <DashboardShell user={{ name: userProfile?.fullName || "Patient", role: 'patient' }}>
      <div className="flex flex-col gap-6">
        <div className={cn("flex flex-col gap-4 md:flex-row md:items-center md:justify-between", isRTL ? 'md:flex-row-reverse' : '')}>
          <div className={isRTL ? 'text-right' : ''}>
            <h1 className="text-3xl font-bold tracking-tight font-headline text-primary">{t.myAppointments}</h1>
            <p className="text-muted-foreground">{t.manageSchedules}</p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 shadow-md">
                <Plus className={cn(isRTL ? 'ml-2' : 'mr-2', "h-4 w-4")} /> {t.bookNewAppointment}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <form onSubmit={handleBookAppointment}>
                <DialogHeader className={isRTL ? 'text-right' : ''}>
                  <DialogTitle className="font-headline">{t.bookNewAppointment}</DialogTitle>
                  <DialogDescription>
                    {isRTL ? "جزئیات نوبت خود را وارد کنید" : "Enter the details for your new hospital visit."}
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className={cn("grid grid-cols-4 items-center gap-4", isRTL ? 'flex-row-reverse' : '')}>
                    <Label htmlFor="doctor" className={isRTL ? 'text-left' : 'text-right'}>{t.doctor}</Label>
                    <Select value={formData.doctorId} onValueChange={(v) => handleInputChange('doctorId', v)} required>
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder={isRTL ? "انتخاب پزشک" : "Select Doctor"} />
                      </SelectTrigger>
                      <SelectContent>
                        {doctors?.map((doc) => (
                          <SelectItem key={doc.id} value={doc.id}>{doc.fullName} ({doc.specialization})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className={cn("grid grid-cols-4 items-center gap-4", isRTL ? 'flex-row-reverse' : '')}>
                    <Label htmlFor="date" className={isRTL ? 'text-left' : 'text-right'}>{isRTL ? "تاریخ" : "Date"}</Label>
                    <Input id="date" type="date" required value={formData.date} onChange={(e) => handleInputChange('date', e.target.value)} className="col-span-3" />
                  </div>
                  <div className={cn("grid grid-cols-4 items-center gap-4", isRTL ? 'flex-row-reverse' : '')}>
                    <Label htmlFor="time" className={isRTL ? 'text-left' : 'text-right'}>{t.time}</Label>
                    <Input id="time" type="time" required value={formData.time} onChange={(e) => handleInputChange('time', e.target.value)} className="col-span-3" />
                  </div>
                  <div className={cn("grid grid-cols-4 items-center gap-4", isRTL ? 'flex-row-reverse' : '')}>
                    <Label htmlFor="type" className={isRTL ? 'text-left' : 'text-right'}>{t.type}</Label>
                    <Select value={formData.type} onValueChange={(v) => handleInputChange('type', v)}>
                      <SelectTrigger className="col-span-3">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Checkup">{t.checkup}</SelectItem>
                        <SelectItem value="Consultation">{t.consultation}</SelectItem>
                        <SelectItem value="LabTest">{t.labTest}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className={cn("grid grid-cols-4 items-center gap-4", isRTL ? 'flex-row-reverse' : '')}>
                    <Label htmlFor="reason" className={isRTL ? 'text-left' : 'text-right'}>{t.reason}</Label>
                    <Input id="reason" placeholder={t.reasonPlaceholder} value={formData.reason} onChange={(e) => handleInputChange('reason', e.target.value)} className="col-span-3" />
                  </div>
                </div>
                <DialogFooter className={isRTL ? 'flex-row-reverse' : ''}>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>{t.cancel}</Button>
                  <Button type="submit" disabled={isSubmitting}>{isSubmitting ? t.booking : t.confirmBooking}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="border-none shadow-sm overflow-hidden">
          <CardHeader className="bg-primary/5 pb-4">
            <CardTitle className={cn("text-lg font-headline flex items-center gap-2", isRTL ? "flex-row-reverse" : "")}>
              <CalendarCheck className="h-5 w-5 text-primary" /> {t.scheduleFor}
            </CardTitle>
            <CardDescription>{isRTL ? "تاریخچه و نوبت‌های آینده شما" : "Your upcoming and past hospital visits."}</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.time}</TableHead>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.doctor}</TableHead>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.type}</TableHead>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.status}</TableHead>
                  <TableHead className={isRTL ? "text-left" : "text-right"}>{t.actions}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={5} className="h-24 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" /></TableCell></TableRow>
                ) : appointments.length > 0 ? (
                  appointments.map((appt) => (
                    <TableRow key={appt.id} className="group hover:bg-muted/10 transition-colors">
                      <TableCell className={cn(isRTL ? 'text-right' : '', "py-4")}>
                        <div className={cn("flex items-center gap-2", isRTL ? 'flex-row-reverse' : '')}>
                          <Calendar className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs font-medium">
                            {new Date(appt.appointmentDateTime).toLocaleDateString(isRTL ? 'fa-IR' : 'en-US')} • {new Date(appt.appointmentDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className={isRTL ? "text-right" : ""}>
                        <div className={cn("flex items-center gap-2", isRTL ? "flex-row-reverse" : "")}>
                          <User className="h-3 w-3 text-primary/60" />
                          <span className="font-semibold">{appt.doctorName}</span>
                        </div>
                      </TableCell>
                      <TableCell className={isRTL ? "text-right" : ""}>
                        <Badge variant="outline" className="text-[10px] bg-secondary/10">
                          {t[appt.type?.toLowerCase() as keyof typeof t] || appt.type}
                        </Badge>
                      </TableCell>
                      <TableCell className={isRTL ? "text-right" : ""}>
                        <Badge variant={appt.status === 'Confirmed' ? 'default' : appt.status === 'Cancelled' ? 'destructive' : 'secondary'}>
                          {t[appt.status?.toLowerCase() as keyof typeof t] || appt.status}
                        </Badge>
                      </TableCell>
                      <TableCell className={isRTL ? "text-left" : "text-right"}>
                        {appt.status === 'Confirmed' && (
                          <div className={cn("flex items-center gap-2", isRTL ? "flex-row-reverse" : "justify-end")}>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="text-destructive hover:bg-destructive/10 text-[10px] font-bold h-7"
                              onClick={() => handleCancelAppointment(appt.id)}
                            >
                              <XCircle className={cn(isRTL ? "ml-1" : "mr-1", "h-3 w-3")} /> {t.cancelAppointment}
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground italic">
                      <div className="flex flex-col items-center gap-2">
                        <AlertCircle className="h-8 w-8 opacity-20" />
                        <p>{t.noUpcomingAppointments}</p>
                      </div>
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