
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
import { useLanguage } from '@/components/language-context';

export default function AppointmentsPage() {
  const { firestore, user } = useFirebase();
  const { t, language } = useLanguage();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const isRTL = language === 'fa';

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
          title: language === 'fa' ? "نوبت رزرو شد" : "Appointment Booked",
          description: language === 'fa' ? `نوبت برای ${formData.patientName} با پزشک ${formData.doctorName} ثبت شد.` : `Scheduled for ${formData.patientName} with ${formData.doctorName}.`,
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
        <div className={`flex flex-col gap-4 md:flex-row md:items-center md:justify-between ${isRTL ? 'md:flex-row-reverse' : ''}`}>
          <div className={isRTL ? 'text-right' : ''}>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight font-headline">{t.appointments}</h1>
            <p className="text-sm text-muted-foreground">{t.manageSchedules}</p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full md:w-auto bg-primary hover:bg-primary/90">
                <Plus className={`${isRTL ? 'ml-2' : 'mr-2'} h-4 w-4`} /> {t.bookNewAppointment}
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
                  <div className={`grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Label htmlFor="patient" className={isRTL ? 'sm:text-left' : 'sm:text-right'}>{t.patient}</Label>
                    <Input 
                      id="patient" 
                      placeholder={t.patientNamePlaceholder} 
                      className="sm:col-span-3" 
                      required 
                      value={formData.patientName}
                      onChange={(e) => handleInputChange('patientName', e.target.value)}
                    />
                  </div>
                  <div className={`grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Label htmlFor="doctor" className={isRTL ? 'sm:text-left' : 'sm:text-right'}>{t.doctor}</Label>
                    <Input 
                      id="doctor" 
                      placeholder={t.doctorNamePlaceholder} 
                      className="sm:col-span-3" 
                      required 
                      value={formData.doctorName}
                      onChange={(e) => handleInputChange('doctorName', e.target.value)}
                    />
                  </div>
                  <div className={`grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Label htmlFor="time" className={isRTL ? 'sm:text-left' : 'sm:text-right'}>{t.time}</Label>
                    <Input 
                      id="time" 
                      type="time"
                      className="sm:col-span-3" 
                      required 
                      value={formData.time}
                      onChange={(e) => handleInputChange('time', e.target.value)}
                    />
                  </div>
                  <div className={`grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Label htmlFor="type" className={isRTL ? 'sm:text-left' : 'sm:text-right'}>{t.type}</Label>
                    <Select 
                      value={formData.type} 
                      onValueChange={(value) => handleInputChange('type', value)}
                    >
                      <SelectTrigger className="sm:col-span-3">
                        <SelectValue placeholder={t.selectType} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Checkup">{t.checkup}</SelectItem>
                        <SelectItem value="Consultation">{t.consultation}</SelectItem>
                        <SelectItem value="Lab Test">{t.labTest}</SelectItem>
                        <SelectItem value="Emergency">{t.emergency}</SelectItem>
                        <SelectItem value="Follow-up">{t.followUp}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className={`grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Label htmlFor="reason" className={isRTL ? 'sm:text-left' : 'sm:text-right'}>{t.reason}</Label>
                    <Input 
                      id="reason" 
                      placeholder={t.reasonPlaceholder} 
                      className="sm:col-span-3" 
                      value={formData.reason}
                      onChange={(e) => handleInputChange('reason', e.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter className={`flex-col sm:flex-row gap-2 ${isRTL ? 'sm:flex-row-reverse' : ''}`}>
                  <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={() => setIsDialogOpen(false)}>{t.cancel}</Button>
                  <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className={`${isRTL ? 'ml-2' : 'mr-2'} h-4 w-4 animate-spin`} />
                        {t.booking}
                      </>
                    ) : (
                      t.confirmBooking
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className={`grid gap-6 grid-cols-1 lg:grid-cols-12 ${isRTL ? 'lg:flex-row-reverse' : ''}`}>
          {/* Calendar Sidebar */}
          <Card className="lg:col-span-4 h-fit">
            <CardHeader>
              <CardTitle className={`text-lg font-headline text-center ${isRTL ? 'lg:text-right' : 'lg:text-left'}`}>{t.selectDate}</CardTitle>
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
                <h4 className={`text-sm font-semibold flex items-center gap-2 text-primary ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <CalendarDays className="h-4 w-4" /> {t.selectedDateStats}
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-muted/50 p-3 rounded-lg">
                    <p className={`text-[10px] text-muted-foreground font-medium uppercase tracking-tight ${isRTL ? 'text-right' : ''}`}>{t.dailyTotal}</p>
                    <p className={`text-lg font-bold ${isRTL ? 'text-right' : ''}`}>{filteredAppointments.length}</p>
                  </div>
                  <div className="bg-primary/5 p-3 rounded-lg border border-primary/10">
                    <p className={`text-[10px] text-primary font-medium uppercase tracking-tight ${isRTL ? 'text-right' : ''}`}>{t.active}</p>
                    <p className={`text-lg font-bold text-primary ${isRTL ? 'text-right' : ''}`}>
                      {filteredAppointments.filter(a => a.status === 'Confirmed').length}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Appointment List */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className={`flex flex-col gap-3 sm:flex-row sm:items-center ${isRTL ? 'sm:flex-row-reverse' : ''}`}>
              <div className="relative flex-1">
                <Search className={`absolute ${isRTL ? 'right-2.5' : 'left-2.5'} top-2.5 h-4 w-4 text-muted-foreground`} />
                <Input 
                  placeholder={t.searchAppointments} 
                  className={`${isRTL ? 'pr-8 text-right' : 'pl-8'} bg-card h-10`} 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="outline" size="sm" className="h-10">
                <Filter className={`${isRTL ? 'ml-2' : 'mr-2'} h-4 w-4`} /> {t.filter}
              </Button>
            </div>

            <Card className="overflow-hidden">
              <CardHeader className={`pb-2 ${isRTL ? 'text-right' : ''}`}>
                <CardTitle className="text-lg md:text-xl font-headline">{t.scheduleFor} {date?.toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US') || 'Today'}</CardTitle>
                <CardDescription className="text-xs">{t.liveDataFetched}</CardDescription>
              </CardHeader>
              <CardContent className="p-0 sm:p-6">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-muted/50 sm:bg-transparent">
                      <TableRow>
                        <TableHead className={`whitespace-nowrap ${isRTL ? 'text-right' : ''}`}>{t.time}</TableHead>
                        <TableHead className={`whitespace-nowrap ${isRTL ? 'text-right' : ''}`}>{t.patient}</TableHead>
                        <TableHead className={`whitespace-nowrap hidden sm:table-cell ${isRTL ? 'text-right' : ''}`}>{t.doctor}</TableHead>
                        <TableHead className={`whitespace-nowrap hidden md:table-cell ${isRTL ? 'text-right' : ''}`}>{t.type}</TableHead>
                        <TableHead className={`whitespace-nowrap ${isRTL ? 'text-right' : ''}`}>{t.status}</TableHead>
                        <TableHead className={isRTL ? 'text-left' : 'text-right'}></TableHead>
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
                            <TableCell className={`font-medium text-primary py-4 ${isRTL ? 'text-right' : ''}`}>
                              <div className={`flex items-center gap-2 whitespace-nowrap ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <Clock className="h-3 w-3" />
                                <span className="text-xs sm:text-sm">
                                  {appt.appointmentDateTime ? new Date(appt.appointmentDateTime).toLocaleTimeString(language === 'fa' ? 'fa-IR' : 'en-US', { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className={`py-4 ${isRTL ? 'text-right' : ''}`}>
                              <div className="flex flex-col">
                                <span className="text-sm font-semibold sm:font-medium">{appt.patientName}</span>
                                <span className="text-[10px] text-muted-foreground sm:hidden">{appt.doctorName}</span>
                              </div>
                            </TableCell>
                            <TableCell className={`text-muted-foreground hidden sm:table-cell py-4 ${isRTL ? 'text-right' : ''}`}>
                              <span className="text-sm">{appt.doctorName}</span>
                            </TableCell>
                            <TableCell className={`hidden md:table-cell py-4 ${isRTL ? 'text-right' : ''}`}>
                              <Badge variant="outline" className="text-[10px] font-normal whitespace-nowrap">
                                {t[appt.type?.toLowerCase() as keyof typeof t] || appt.type || t.checkup}
                              </Badge>
                            </TableCell>
                            <TableCell className={`py-4 ${isRTL ? 'text-right' : ''}`}>
                              <Badge 
                                className="rounded-sm px-1.5 py-0 h-5 text-[10px]"
                                variant={
                                  appt.status === 'Confirmed' ? 'default' : 
                                  appt.status === 'Pending' ? 'secondary' : 
                                  'outline'
                                }
                              >
                                {t[appt.status?.toLowerCase() as keyof typeof t] || appt.status}
                              </Badge>
                            </TableCell>
                            <TableCell className={isRTL ? 'text-left py-4' : 'text-right py-4'}>
                              <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={6} className="h-32 text-center text-muted-foreground italic">
                            {t.noAppointmentsFound}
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
