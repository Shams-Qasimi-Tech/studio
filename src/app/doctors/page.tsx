
"use client"

import React from 'react';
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
  Search
} from 'lucide-react';
import { Input } from '@/components/ui/input';

const doctorData = [
  { id: '1', name: 'Dr. Michael Chen', specialty: 'Cardiology', email: 'm.chen@hospital.com', phone: '555-0201', availability: 'Mon, Wed, Fri', patients: 45, image: 'https://picsum.photos/seed/doc1/200/200' },
  { id: '2', name: 'Dr. Sarah Smith', specialty: 'Pediatrics', email: 's.smith@hospital.com', phone: '555-0202', availability: 'Daily', patients: 120, image: 'https://picsum.photos/seed/doc2/200/200' },
  { id: '3', name: 'Dr. Linda Brown', specialty: 'Neurology', email: 'l.brown@hospital.com', phone: '555-0203', availability: 'Tue, Thu', patients: 28, image: 'https://picsum.photos/seed/doc3/200/200' },
  { id: '4', name: 'Dr. Robert Gray', specialty: 'Orthopedics', email: 'r.gray@hospital.com', phone: '555-0204', availability: 'Mon-Thu', patients: 62, image: 'https://picsum.photos/seed/doc4/200/200' },
];

export default function DoctorsPage() {
  return (
    <DashboardShell user={{ name: "Administrator", role: "admin" }}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Doctors Directory</h1>
            <p className="text-muted-foreground">Manage hospital medical staff and their schedules.</p>
          </div>
          <Button className="bg-primary hover:bg-primary/90">
            <Stethoscope className="mr-2 h-4 w-4" /> Register New Doctor
          </Button>
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name or specialization..." className="pl-8 bg-card" />
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {doctorData.map((doc) => (
            <Card key={doc.id} className="overflow-hidden hover:shadow-md transition-shadow">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <Avatar className="h-16 w-16 border-2 border-primary/20">
                    <AvatarImage src={doc.image} alt={doc.name} />
                    <AvatarFallback>{doc.name.split(' ')[1][0]}</AvatarFallback>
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
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
