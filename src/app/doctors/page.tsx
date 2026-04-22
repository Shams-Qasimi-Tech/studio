
"use client"

import React, { useState } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription,
  CardFooter
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Phone, 
  Mail, 
  Calendar, 
  Stethoscope,
  MoreVertical,
  Search,
  Loader2,
  Image as ImageIcon,
  User,
  Info,
  Clock,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { DOCTOR_SPECIALIZATIONS } from '@/lib/constants';
import { useFirebase, useCollection, useDoc, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp, query, where, doc } from 'firebase/firestore';
import { useLanguage } from '@/components/language-context';

export default function DoctorsPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const { t, language } = useLanguage();

  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRTL = language === 'fa';

  // Fetch user profile first to ensure security rules see the staff status
  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userProfile } = useDoc(userProfileRef);

  // Guard query with profile verification
  const doctorsRef = useMemoFirebase(() => {
    if (!firestore || !user || !userProfile) return null;
    return collection(firestore, 'doctors');
  }, [firestore, user, userProfile]);

  const { data: doctors, isLoading } = useCollection(doctorsRef);

  const [formData, setFormData] = useState({
    name: '',
    specialty: '',
    email: '',
    phone: '',
    availability: '',
    photoUrl: ''
  });

  // Fetch appointments for the selected doctor when the dialog is open
  const appointmentsRef = useMemoFirebase(() => {
    if (!firestore || !selectedDoctor || !userProfile) return null;
    return collection(firestore, 'appointments');
  }, [firestore, selectedDoctor, userProfile]);

  const doctorAppointmentsQuery = useMemoFirebase(() => {
    if (!appointmentsRef || !selectedDoctor) return null;
    return query(
      appointmentsRef, 
      where('doctorId', '==', selectedDoctor.id)
    );
  }, [appointmentsRef, selectedDoctor]);

  const { data: doctorAppointments, isLoading: isLoadingSchedule } = useCollection(doctorAppointmentsQuery);

  // Sort appointments in memory to avoid indexing issues
  const sortedDoctorAppointments = React.useMemo(() => {
    if (!doctorAppointments) return [];
    return [...doctorAppointments].sort((a, b) => {
      const dateA = new Date(a.appointmentDateTime || 0).getTime();
      const dateB = new Date(b.appointmentDateTime || 0).getTime();
      return dateA - dateB;
    });
  }, [doctorAppointments]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAddDoctor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorsRef) return;
    setIsSubmitting(true);

    const newDoctorData = {
      fullName: formData.name.startsWith('Dr.') ? formData.name : `Dr. ${formData.name}`,
      specialization: formData.specialty,
      email: formData.email,
      contactNumber: formData.phone,
      userId: `demo-user-${Math.random().toString(36).substr(2, 9)}`, 
      bio: `Professional in ${formData.specialty} with availability: ${formData.availability}`,
      photoUrl: formData.photoUrl || '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    addDocumentNonBlocking(doctorsRef, newDoctorData)
      .then(() => {
        setIsSubmitting(false);
        setIsDialogOpen(false);
        setFormData({
          name: '',
          specialty: '',
          email: '',
          phone: '',
          availability: '',
          photoUrl: ''
        });
        toast({
          title: language === 'fa' ? "پزشک ثبت شد" : "Doctor Registered",
          description: language === 'fa' ? `${newDoctorData.fullName} به کادر پزشکی اضافه شد.` : `${newDoctorData.fullName} has been added to the medical staff.`,
        });
      });
  };

  const handleOpenView = (doc: any) => {
    setSelectedDoctor(doc);
    setTimeout(() => {
      setIsViewDialogOpen(true);
    }, 50);
  };

  const filteredDoctors = (doctors || []).filter(doc => 
    doc.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.specialization?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardShell user={{ name: userProfile?.fullName || user?.email?.split('@')[0] || "Staff", role: userProfile?.role || "admin" }}>
      <div className="flex flex-col gap-6">
        <div className={`flex flex-col gap-2 md:flex-row md:items-center md:justify-between ${isRTL ? 'md:flex-row-reverse' : ''}`}>
          <div className={isRTL ? 'text-right' : ''}>
            <h1 className="text-3xl font-bold tracking-tight font-headline text-primary">{t.doctorsDirectory}</h1>
            <p className="text-muted-foreground">{t.manageStaffSchedules}</p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90">
                <Stethoscope className={`${isRTL ? 'ml-2' : 'mr-2'} h-4 w-4`} /> {t.registerNewDoctor}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <form onSubmit={handleAddDoctor}>
                <DialogHeader className={isRTL ? 'text-right' : ''}>
                  <DialogTitle className="font-headline">{t.registerNewDoctor}</DialogTitle>
                  <DialogDescription>
                    {t.medicalProfessionalDetails}
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className={`grid grid-cols-4 items-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Label htmlFor="name" className={isRTL ? 'text-left' : 'text-right'}>{t.fullName}</Label>
                    <Input 
                      id="name" 
                      placeholder="Jane Doe" 
                      className="col-span-3" 
                      required 
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                    />
                  </div>
                  <div className={`grid grid-cols-4 items-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Label htmlFor="specialty" className={isRTL ? 'text-left' : 'text-right'}>{t.specialty}</Label>
                    <Select 
                      value={formData.specialty} 
                      onValueChange={(value) => handleInputChange('specialty', value)}
                      required
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder={t.selectSpecialty} />
                      </SelectTrigger>
                      <SelectContent>
                        {DOCTOR_SPECIALIZATIONS.map((spec) => (
                          <SelectItem key={spec} value={spec}>{spec}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className={`grid grid-cols-4 items-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Label htmlFor="email" className={isRTL ? 'text-left' : 'text-right'}>{t.emailAddress}</Label>
                    <Input 
                      id="email" 
                      type="email"
                      placeholder="j.doe@hospital.com" 
                      className="col-span-3" 
                      required 
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                    />
                  </div>
                  <div className={`grid grid-cols-4 items-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Label htmlFor="phone" className={isRTL ? 'text-left' : 'text-right'}>{t.phoneNumber}</Label>
                    <Input 
                      id="phone" 
                      placeholder="555-0000" 
                      className="col-span-3" 
                      required 
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                    />
                  </div>
                  <div className={`grid grid-cols-4 items-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Label htmlFor="availability" className={isRTL ? 'text-left' : 'text-right'}>{t.availability}</Label>
                    <Input 
                      id="availability" 
                      placeholder="e.g. Mon, Wed, Fri" 
                      className="col-span-3" 
                      required 
                      value={formData.availability}
                      onChange={(e) => handleInputChange('availability', e.target.value)}
                    />
                  </div>
                  <div className={`grid grid-cols-4 items-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Label htmlFor="photoUrl" className={isRTL ? 'text-left' : 'text-right'}>{t.photoUrl}</Label>
                    <div className="col-span-3 relative">
                      <ImageIcon className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-3 h-4 w-4 text-muted-foreground`} />
                      <Input 
                        id="photoUrl" 
                        placeholder="https://example.com/photo.jpg" 
                        className={isRTL ? 'pr-10' : 'pl-10'}
                        value={formData.photoUrl}
                        onChange={(e) => handleInputChange('photoUrl', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
                <DialogFooter className={isRTL ? 'flex-row-reverse' : ''}>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>{t.cancel}</Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className={`${isRTL ? 'ml-2' : 'mr-2'} h-4 w-4 animate-spin`} />
                        {t.saving}
                      </>
                    ) : (
                      t.registerDoctor
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="relative">
          <Search className={`absolute ${isRTL ? 'right-2.5' : 'left-2.5'} top-2.5 h-4 w-4 text-muted-foreground`} />
          <Input 
            placeholder={t.searchBySpecialization}
            className={`${isRTL ? 'pr-8' : 'pl-8'} bg-card`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {isLoading ? (
            <div className="col-span-full h-40 flex flex-col items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="mt-2 text-sm text-muted-foreground">
                {language === 'fa' ? 'در حال بارگذاری کادر پزشکی...' : 'Loading medical staff...'}
              </p>
            </div>
          ) : filteredDoctors.length > 0 ? (
            filteredDoctors.map((docItem) => (
              <Card key={docItem.id} className="overflow-hidden hover:shadow-md transition-shadow group">
                <CardHeader className="pb-4">
                  <div className={`flex items-start justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Avatar className="h-16 w-16 border-2 border-primary/20">
                      <AvatarImage 
                        src={docItem.photoUrl || `https://picsum.photos/seed/${docItem.id}/200/200`} 
                        alt={docItem.fullName} 
                      />
                      <AvatarFallback>{docItem.fullName?.split(' ').pop()?.[0]}</AvatarFallback>
                    </Avatar>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align={isRTL ? "start" : "end"}>
                        <DropdownMenuItem className={isRTL ? 'flex-row-reverse text-right' : ''} onSelect={() => handleOpenView(docItem)}>
                          <User className={`${isRTL ? 'ml-2' : 'mr-2'} h-4 w-4 text-primary`} /> {t.profileView}
                        </DropdownMenuItem>
                        <DropdownMenuItem className={isRTL ? 'flex-row-reverse text-right' : ''} onSelect={() => handleOpenView(docItem)}>
                          <Calendar className={`${isRTL ? 'ml-2' : 'mr-2'} h-4 w-4 text-primary`} /> {t.clinicalSchedule}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className={`mt-4 ${isRTL ? 'text-right' : ''}`}>
                    <CardTitle className="text-lg font-headline">{docItem.fullName}</CardTitle>
                    <CardDescription className={`flex items-center gap-1 text-primary font-medium ${isRTL ? 'flex-row-reverse' : ''}`}>
                      <Stethoscope className="h-3 w-3" /> {docItem.specialization}
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className={`space-y-3 pb-6 ${isRTL ? 'text-right' : ''}`}>
                  <div className={`flex items-center gap-2 text-sm text-muted-foreground ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Phone className="h-4 w-4" /> {docItem.contactNumber}
                  </div>
                  <div className={`flex items-center gap-2 text-sm text-muted-foreground ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Mail className="h-4 w-4" /> {docItem.email}
                  </div>
                </CardContent>
                <CardFooter className="border-t bg-muted/20 p-3">
                  <Button variant="ghost" className="w-full text-xs font-semibold hover:bg-primary/10 hover:text-primary" size="sm" onClick={() => handleOpenView(docItem)}>
                    {t.clinicalSchedule}
                  </Button>
                </CardFooter>
              </Card>
            ))
          ) : (
            <div className="col-span-full h-40 flex items-center justify-center text-muted-foreground italic">
              {language === 'fa' ? 'پزشکی مطابق جستجوی شما یافت نشد.' : 'No doctors found matching your search.'}
            </div>
          )}
        </div>
      </div>

      {/* Doctor Details & Schedule Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader className={isRTL ? 'text-right' : ''}>
            <DialogTitle className={`font-headline flex items-center gap-2 text-primary ${isRTL ? 'flex-row-reverse' : ''}`}>
              <Stethoscope className="h-5 w-5" /> {t.doctorWorkspace}
            </DialogTitle>
          </DialogHeader>
          
          {selectedDoctor && (
            <Tabs defaultValue="profile" className="w-full mt-4" dir={language === 'fa' ? 'rtl' : 'ltr'}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="profile">{t.professionalProfile}</TabsTrigger>
                <TabsTrigger value="schedule">{t.clinicalSchedule}</TabsTrigger>
              </TabsList>

              <TabsContent value="profile" className="space-y-6 py-4">
                <div className={`flex items-center gap-4 bg-muted/20 p-4 rounded-xl border border-primary/10 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <Avatar className="h-16 w-16 border-2 border-primary/20">
                    <AvatarImage 
                      src={selectedDoctor.photoUrl || `https://picsum.photos/seed/${selectedDoctor.id}/200/200`} 
                    />
                    <AvatarFallback>{selectedDoctor.fullName?.[0]}</AvatarFallback>
                  </Avatar>
                  <div className={isRTL ? 'text-right' : ''}>
                    <h3 className="font-bold text-lg">{selectedDoctor.fullName}</h3>
                    <Badge variant="secondary" className="bg-primary/10 text-primary border-none">
                      {selectedDoctor.specialization}
                    </Badge>
                  </div>
                </div>

                <div className={`grid grid-cols-1 gap-4 text-sm ${isRTL ? 'text-right' : ''}`}>
                  <div className={`flex items-center gap-3 p-3 rounded-lg border bg-card ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Phone className="h-4 w-4 text-primary" />
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold uppercase text-muted-foreground">{t.contactNumber}</span>
                      <span className="font-medium">{selectedDoctor.contactNumber}</span>
                    </div>
                  </div>
                  <div className={`flex items-center gap-3 p-3 rounded-lg border bg-card ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Mail className="h-4 w-4 text-primary" />
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold uppercase text-muted-foreground">{t.emailAddress}</span>
                      <span className="font-medium">{selectedDoctor.email}</span>
                    </div>
                  </div>
                </div>

                <div className={`space-y-2 bg-muted/10 p-4 rounded-xl border border-dashed ${isRTL ? 'text-right' : ''}`}>
                  <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <Info className="h-3 w-3" /> {t.professionalBio}
                  </div>
                  <p className="text-sm leading-relaxed text-foreground">
                    {selectedDoctor.bio || (language === 'fa' ? "اطلاعاتی ارائه نشده است." : "No biographical information provided.")}
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="schedule" className="py-4 space-y-4">
                <div className={`bg-primary/5 p-4 rounded-xl border border-primary/10 mb-4 ${isRTL ? 'text-right' : ''}`}>
                  <h4 className={`text-sm font-bold flex items-center gap-2 text-primary ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <CalendarCheck className="h-4 w-4" /> {t.upcomingAppointments}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1">{t.liveClinicalSchedule} {selectedDoctor.fullName}</p>
                </div>

                <div className="space-y-3">
                  {isLoadingSchedule ? (
                    <div className="flex flex-col items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <p className="text-xs text-muted-foreground mt-2">{language === 'fa' ? 'در حال دریافت برنامه...' : 'Fetching schedule...'}</p>
                    </div>
                  ) : sortedDoctorAppointments.length > 0 ? (
                    sortedDoctorAppointments.map((appt) => (
                      <div key={appt.id} className={`flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30 transition-colors group ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                          <div className="bg-primary/10 p-2 rounded-lg">
                            <Clock className="h-4 w-4 text-primary" />
                          </div>
                          <div className={`flex flex-col ${isRTL ? 'text-right' : ''}`}>
                            <span className="text-sm font-bold">{appt.patientName}</span>
                            <span className="text-[10px] text-muted-foreground">{appt.type || (language === 'fa' ? 'ویزیت عمومی' : 'General Consultation')}</span>
                          </div>
                        </div>
                        <div className={isRTL ? 'text-left' : 'text-right'}>
                          <span className="text-xs font-bold text-primary">
                            {appt.appointmentDateTime ? new Date(appt.appointmentDateTime).toLocaleTimeString(language === 'fa' ? 'fa-IR' : 'en-US', { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                          </span>
                          <p className="text-[10px] text-muted-foreground">
                            {appt.appointmentDateTime ? new Date(appt.appointmentDateTime).toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US') : ''}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 border rounded-xl border-dashed">
                      <Calendar className="h-8 w-8 text-muted-foreground mx-auto opacity-20" />
                      <p className="text-sm text-muted-foreground mt-2">{t.noAppointmentsScheduled}</p>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          )}
          
          <DialogFooter className={isRTL ? 'flex-row-reverse' : ''}>
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>{t.closeWorkspace}</Button>
            <Button className="bg-primary">{t.editDetails}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
