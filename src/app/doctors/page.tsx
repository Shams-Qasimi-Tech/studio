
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

export default function DoctorsPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    // Removed orderBy to avoid composite index requirement and permission errors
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
          title: "Doctor Registered",
          description: `${newDoctorData.fullName} has been added to the medical staff.`,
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
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline text-primary">Doctors Directory</h1>
            <p className="text-muted-foreground">Manage hospital medical staff and their clinical schedules.</p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90">
                <Stethoscope className="mr-2 h-4 w-4" /> Register New Doctor
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <form onSubmit={handleAddDoctor}>
                <DialogHeader>
                  <DialogTitle className="font-headline">Register New Doctor</DialogTitle>
                  <DialogDescription>
                    Add a new medical professional to the HealthSphere staff.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right">Full Name</Label>
                    <Input 
                      id="name" 
                      placeholder="Jane Doe" 
                      className="col-span-3" 
                      required 
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="specialty" className="text-right">Specialty</Label>
                    <Select 
                      value={formData.specialty} 
                      onValueChange={(value) => handleInputChange('specialty', value)}
                      required
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select specialty" />
                      </SelectTrigger>
                      <SelectContent>
                        {DOCTOR_SPECIALIZATIONS.map((spec) => (
                          <SelectItem key={spec} value={spec}>{spec}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="email" className="text-right">Email</Label>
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
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="phone" className="text-right">Phone</Label>
                    <Input 
                      id="phone" 
                      placeholder="555-0000" 
                      className="col-span-3" 
                      required 
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="availability" className="text-right">Availability</Label>
                    <Input 
                      id="availability" 
                      placeholder="e.g. Mon, Wed, Fri" 
                      className="col-span-3" 
                      required 
                      value={formData.availability}
                      onChange={(e) => handleInputChange('availability', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="photoUrl" className="text-right">Photo URL</Label>
                    <div className="col-span-3 relative">
                      <ImageIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="photoUrl" 
                        placeholder="https://example.com/photo.jpg" 
                        className="pl-10"
                        value={formData.photoUrl}
                        onChange={(e) => handleInputChange('photoUrl', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Register Doctor"
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search by name or specialization..." 
            className="pl-8 bg-card" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {isLoading ? (
            <div className="col-span-full h-40 flex flex-col items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="mt-2 text-sm text-muted-foreground">Loading medical staff...</p>
            </div>
          ) : filteredDoctors.length > 0 ? (
            filteredDoctors.map((docItem) => (
              <Card key={docItem.id} className="overflow-hidden hover:shadow-md transition-shadow group">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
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
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => handleOpenView(docItem)}>
                          <User className="mr-2 h-4 w-4 text-primary" /> View Full Profile
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => handleOpenView(docItem)}>
                          <Calendar className="mr-2 h-4 w-4 text-primary" /> Manage Schedule
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="mt-4">
                    <CardTitle className="text-lg font-headline">{docItem.fullName}</CardTitle>
                    <CardDescription className="flex items-center gap-1 text-primary font-medium">
                      <Stethoscope className="h-3 w-3" /> {docItem.specialization}
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 pb-6">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-4 w-4" /> {docItem.contactNumber}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="h-4 w-4" /> {docItem.email}
                  </div>
                </CardContent>
                <CardFooter className="border-t bg-muted/20 p-3">
                  <Button variant="ghost" className="w-full text-xs font-semibold hover:bg-primary/10 hover:text-primary" size="sm" onClick={() => handleOpenView(docItem)}>
                    View Schedule
                  </Button>
                </CardFooter>
              </Card>
            ))
          ) : (
            <div className="col-span-full h-40 flex items-center justify-center text-muted-foreground italic">
              No doctors found matching your search.
            </div>
          )}
        </div>
      </div>

      {/* Doctor Details & Schedule Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle className="font-headline flex items-center gap-2 text-primary">
              <Stethoscope className="h-5 w-5" /> Doctor Workspace
            </DialogTitle>
          </DialogHeader>
          
          {selectedDoctor && (
            <Tabs defaultValue="profile" className="w-full mt-4">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="profile">Professional Profile</TabsTrigger>
                <TabsTrigger value="schedule">Clinical Schedule</TabsTrigger>
              </TabsList>

              <TabsContent value="profile" className="space-y-6 py-4">
                <div className="flex items-center gap-4 bg-muted/20 p-4 rounded-xl border border-primary/10">
                  <Avatar className="h-16 w-16 border-2 border-primary/20">
                    <AvatarImage 
                      src={selectedDoctor.photoUrl || `https://picsum.photos/seed/${selectedDoctor.id}/200/200`} 
                    />
                    <AvatarFallback>{selectedDoctor.fullName?.[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-bold text-lg">{selectedDoctor.fullName}</h3>
                    <Badge variant="secondary" className="bg-primary/10 text-primary border-none">
                      {selectedDoctor.specialization}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 text-sm">
                  <div className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                    <Phone className="h-4 w-4 text-primary" />
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold uppercase text-muted-foreground">Contact Number</span>
                      <span className="font-medium">{selectedDoctor.contactNumber}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                    <Mail className="h-4 w-4 text-primary" />
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold uppercase text-muted-foreground">Email Address</span>
                      <span className="font-medium">{selectedDoctor.email}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 bg-muted/10 p-4 rounded-xl border border-dashed">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <Info className="h-3 w-3" /> Professional Bio
                  </div>
                  <p className="text-sm leading-relaxed text-foreground">
                    {selectedDoctor.bio || "No biographical information provided."}
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="schedule" className="py-4 space-y-4">
                <div className="bg-primary/5 p-4 rounded-xl border border-primary/10 mb-4">
                  <h4 className="text-sm font-bold flex items-center gap-2 text-primary">
                    <CalendarCheck className="h-4 w-4" /> Upcoming Appointments
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1">Live clinical schedule for {selectedDoctor.fullName}</p>
                </div>

                <div className="space-y-3">
                  {isLoadingSchedule ? (
                    <div className="flex flex-col items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <p className="text-xs text-muted-foreground mt-2">Fetching schedule...</p>
                    </div>
                  ) : sortedDoctorAppointments.length > 0 ? (
                    sortedDoctorAppointments.map((appt) => (
                      <div key={appt.id} className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30 transition-colors group">
                        <div className="flex items-center gap-3">
                          <div className="bg-primary/10 p-2 rounded-lg">
                            <Clock className="h-4 w-4 text-primary" />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-bold">{appt.patientName}</span>
                            <span className="text-[10px] text-muted-foreground">{appt.type || 'General Consultation'}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-bold text-primary">
                            {appt.appointmentDateTime ? new Date(appt.appointmentDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                          </span>
                          <p className="text-[10px] text-muted-foreground">
                            {appt.appointmentDateTime ? new Date(appt.appointmentDateTime).toLocaleDateString() : ''}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 border rounded-xl border-dashed">
                      <Calendar className="h-8 w-8 text-muted-foreground mx-auto opacity-20" />
                      <p className="text-sm text-muted-foreground mt-2">No appointments scheduled.</p>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>Close Workspace</Button>
            <Button className="bg-primary">Edit Details</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
