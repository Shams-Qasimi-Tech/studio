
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
  Loader2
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
import { DOCTOR_SPECIALIZATIONS } from '@/lib/constants';

const initialDoctorData = [
  { id: '1', name: 'Dr. Michael Chen', specialty: 'Cardiology', email: 'm.chen@hospital.com', phone: '555-0201', availability: 'Mon, Wed, Fri', patients: 45, image: 'https://picsum.photos/seed/doc1/200/200' },
  { id: '2', name: 'Dr. Sarah Smith', specialty: 'Pediatrics', email: 's.smith@hospital.com', phone: '555-0202', availability: 'Daily', patients: 120, image: 'https://picsum.photos/seed/doc2/200/200' },
  { id: '3', name: 'Dr. Linda Brown', specialty: 'Neurology', email: 'l.brown@hospital.com', phone: '555-0203', availability: 'Tue, Thu', patients: 28, image: 'https://picsum.photos/seed/doc3/200/200' },
  { id: '4', name: 'Dr. Robert Gray', specialty: 'Orthopedics', email: 'r.gray@hospital.com', phone: '555-0204', availability: 'Mon-Thu', patients: 62, image: 'https://picsum.photos/seed/doc4/200/200' },
];

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState(initialDoctorData);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: '',
    specialty: '',
    email: '',
    phone: '',
    availability: ''
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAddDoctor = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const newDoctor = {
      id: String(doctors.length + 1),
      name: formData.name.startsWith('Dr.') ? formData.name : `Dr. ${formData.name}`,
      specialty: formData.specialty,
      email: formData.email,
      phone: formData.phone,
      availability: formData.availability,
      patients: 0,
      image: `https://picsum.photos/seed/doc${doctors.length + 1}/200/200`
    };

    setTimeout(() => {
      setDoctors(prev => [...prev, newDoctor]);
      setIsSubmitting(false);
      setIsDialogOpen(false);
      setFormData({
        name: '',
        specialty: '',
        email: '',
        phone: '',
        availability: ''
      });
      toast({
        title: "Doctor Registered",
        description: `${newDoctor.name} has been added to the medical staff.`,
      });
    }, 1200);
  };

  const filteredDoctors = doctors.filter(doc => 
    doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.specialty.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardShell user={{ name: "Administrator", role: "admin" }}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Doctors Directory</h1>
            <p className="text-muted-foreground">Manage hospital medical staff and their schedules.</p>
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
          {filteredDoctors.length > 0 ? (
            filteredDoctors.map((doc) => (
              <Card key={doc.id} className="overflow-hidden hover:shadow-md transition-shadow">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <Avatar className="h-16 w-16 border-2 border-primary/20">
                      <AvatarImage src={doc.image} alt={doc.name} />
                      <AvatarFallback>{doc.name.split(' ').pop()?.[0]}</AvatarFallback>
                    </Avatar>
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="mt-4">
                    <CardTitle className="text-lg font-headline">{doc.name}</CardTitle>
                    <CardDescription className="flex items-center gap-1 text-primary font-medium">
                      <Stethoscope className="h-3 w-3" /> {doc.specialty}
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 pb-6">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-4 w-4" /> {doc.phone}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" /> {doc.availability}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="bg-primary/5 text-primary border-none">
                      {doc.patients} Assigned Patients
                    </Badge>
                  </div>
                </CardContent>
                <CardFooter className="border-t bg-muted/20 p-3">
                  <Button variant="ghost" className="w-full text-xs" size="sm">
                    View Schedule
                  </Button>
                </CardFooter>
              </Card>
            ))
          ) : (
            <div className="col-span-full h-40 flex items-center justify-center text-muted-foreground">
              No doctors found matching your search.
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
