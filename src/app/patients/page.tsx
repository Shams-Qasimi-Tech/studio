
"use client"

import React, { useState } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Search, 
  Plus, 
  Filter, 
  MoreHorizontal, 
  Eye, 
  Edit,
  UserPlus,
  Loader2,
  User,
  Phone,
  MapPin,
  HeartPulse,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { collection, serverTimestamp, doc } from 'firebase/firestore';

export default function PatientsPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  
  // Fetch profile to avoid premature fetch
  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userProfile } = useDoc(userProfileRef);

  // Firestore References - Guard with profile
  const patientsRef = useMemoFirebase(() => {
    if (!firestore || !user || !userProfile) return null;
    return collection(firestore, 'patients');
  }, [firestore, user, userProfile]);

  const { data: patients, isLoading } = useCollection(patientsRef);
  
  // State
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    age: '',
    gender: 'female',
    phoneNumber: '',
    admissionStatus: 'OPD',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    bloodGroup: '',
    allergies: ''
  });

  // Handlers
  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleOpenAdd = () => {
    setFormData({
      fullName: '',
      age: '',
      gender: 'female',
      phoneNumber: '',
      admissionStatus: 'OPD',
      address: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      bloodGroup: '',
      allergies: ''
    });
    setIsAddDialogOpen(true);
  };

  const handleOpenView = (patient: any) => {
    setSelectedPatient(patient);
    setTimeout(() => {
      setIsViewDialogOpen(true);
    }, 50);
  };

  const handleOpenEdit = (patient: any) => {
    setSelectedPatient(patient);
    setFormData({
      fullName: patient.fullName || '',
      age: '', 
      gender: patient.gender || 'female',
      phoneNumber: patient.phoneNumber || '',
      admissionStatus: patient.admissionStatus || 'OPD',
      address: patient.address || '',
      emergencyContactName: patient.emergencyContactName || '',
      emergencyContactPhone: patient.emergencyContactPhone || '',
      bloodGroup: patient.bloodGroup || '',
      allergies: Array.isArray(patient.allergies) ? patient.allergies.join(', ') : ''
    });
    setTimeout(() => {
      setIsEditDialogOpen(true);
    }, 50);
  };

  const handleAddPatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientsRef) return;
    setIsSubmitting(true);
    
    const newPatientData = {
      fullName: formData.fullName,
      dateOfBirth: formData.age ? new Date(new Date().getFullYear() - parseInt(formData.age), 0, 1).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      gender: formData.gender,
      phoneNumber: formData.phoneNumber,
      address: formData.address || 'Not Provided',
      emergencyContactName: formData.emergencyContactName || 'Not Provided',
      emergencyContactPhone: formData.emergencyContactPhone || 'Not Provided',
      admissionStatus: formData.admissionStatus,
      bloodGroup: formData.bloodGroup,
      allergies: formData.allergies ? formData.allergies.split(',').map(s => s.trim()) : [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    addDocumentNonBlocking(patientsRef, newPatientData)
      .then(() => {
        setIsSubmitting(false);
        setIsAddDialogOpen(false);
        toast({
          title: "Patient Registered",
          description: `${newPatientData.fullName} has been added successfully.`,
        });
      });
  };

  const handleUpdatePatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !selectedPatient) return;
    setIsSubmitting(true);

    const patientDocRef = doc(firestore, 'patients', selectedPatient.id);
    const updatedData = {
      fullName: formData.fullName,
      gender: formData.gender,
      phoneNumber: formData.phoneNumber,
      address: formData.address,
      admissionStatus: formData.admissionStatus,
      emergencyContactName: formData.emergencyContactName,
      emergencyContactPhone: formData.emergencyContactPhone,
      bloodGroup: formData.bloodGroup,
      allergies: formData.allergies ? formData.allergies.split(',').map(s => s.trim()) : [],
      updatedAt: serverTimestamp(),
    };

    updateDocumentNonBlocking(patientDocRef, updatedData);
    
    setTimeout(() => {
      setIsSubmitting(false);
      setIsEditDialogOpen(false);
      toast({
        title: "Record Updated",
        description: "Patient profile has been updated in Firestore.",
      });
    }, 500);
  };

  const filteredPatients = (patients || []).filter(patient => 
    patient.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.phoneNumber?.includes(searchTerm)
  );

  return (
    <DashboardShell user={{ name: userProfile?.fullName || user?.email?.split('@')[0] || "Staff", role: userProfile?.role || "receptionist" }}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Patients Registry</h1>
            <p className="text-muted-foreground">Manage hospital medical records and patient demographics.</p>
          </div>
          
          <Button className="bg-primary hover:bg-primary/90" onClick={handleOpenAdd}>
            <UserPlus className="mr-2 h-4 w-4" /> Add New Patient
          </Button>
        </div>

        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, ID, or phone..."
              className="pl-8 bg-card"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button variant="outline" size="sm">
            <Filter className="mr-2 h-4 w-4" /> All Patients
          </Button>
        </div>

        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="w-[100px]">ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Gender</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                    <p className="mt-2 text-xs text-muted-foreground">Syncing records...</p>
                  </TableCell>
                </TableRow>
              ) : filteredPatients.length > 0 ? (
                filteredPatients.map((patient) => (
                  <TableRow key={patient.id} className="group hover:bg-muted/10">
                    <TableCell className="font-mono text-[10px] font-semibold text-muted-foreground">
                      #{patient.id.slice(0, 6).toUpperCase()}
                    </TableCell>
                    <TableCell className="font-semibold">{patient.fullName}</TableCell>
                    <TableCell className="capitalize">{patient.gender}</TableCell>
                    <TableCell className="text-muted-foreground">{patient.phoneNumber}</TableCell>
                    <TableCell>
                      <Badge 
                        className="rounded-full px-3"
                        variant={patient.admissionStatus === 'IPD' ? 'destructive' : 'secondary'}
                      >
                        {patient.admissionStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem onSelect={() => handleOpenView(patient)}>
                            <Eye className="mr-2 h-4 w-4 text-primary" /> Patient Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleOpenEdit(patient)}>
                            <Edit className="mr-2 h-4 w-4 text-primary" /> Profile View
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground italic">
                    No patients found matching your search.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Add Patient Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <form onSubmit={handleAddPatient}>
            <DialogHeader>
              <DialogTitle className="font-headline">Register New Patient</DialogTitle>
              <DialogDescription>
                Create a new electronic medical record in the SahetMand system.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input 
                    id="name" 
                    required 
                    value={formData.fullName}
                    onChange={(e) => handleInputChange('fullName', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input 
                    id="phone" 
                    required 
                    value={formData.phoneNumber}
                    onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="age">Age</Label>
                  <Input 
                    id="age" 
                    type="number" 
                    required 
                    value={formData.age}
                    onChange={(e) => handleInputChange('age', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select value={formData.gender} onValueChange={(v) => handleInputChange('gender', v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bloodGroup">Blood Group</Label>
                  <Input 
                    id="bloodGroup" 
                    placeholder="e.g. O+"
                    value={formData.bloodGroup}
                    onChange={(e) => handleInputChange('bloodGroup', e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input 
                  id="address" 
                  value={formData.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4 border-t pt-4">
                <div className="space-y-2">
                  <Label htmlFor="ecName">Emergency Contact Name</Label>
                  <Input 
                    id="ecName" 
                    value={formData.emergencyContactName}
                    onChange={(e) => handleInputChange('emergencyContactName', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ecPhone">Emergency Contact Phone</Label>
                  <Input 
                    id="ecPhone" 
                    value={formData.emergencyContactPhone}
                    onChange={(e) => handleInputChange('emergencyContactPhone', e.target.value)}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Register Patient"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Details Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={(open) => {
        setIsViewDialogOpen(open);
        if (!open) setSelectedPatient(null);
      }}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle className="font-headline flex items-center gap-2">
              <User className="h-5 w-5 text-primary" /> Patient Medical File
            </DialogTitle>
          </DialogHeader>
          {selectedPatient && (
            <div className="space-y-6 py-4">
              <div className="flex items-center gap-4 bg-muted/20 p-4 rounded-xl">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                  {selectedPatient.fullName?.[0]}
                </div>
                <div>
                  <h3 className="font-bold text-lg">{selectedPatient.fullName}</h3>
                  <p className="text-xs text-muted-foreground font-mono">ID: {selectedPatient.id}</p>
                </div>
                <Badge className="ml-auto" variant={selectedPatient.admissionStatus === 'IPD' ? 'destructive' : 'default'}>
                  {selectedPatient.admissionStatus}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-y-4 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">DOB:</span>
                  <span className="font-medium">{selectedPatient.dateOfBirth}</span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Gender:</span>
                  <span className="font-medium capitalize">{selectedPatient.gender}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Phone:</span>
                  <span className="font-medium">{selectedPatient.phoneNumber}</span>
                </div>
                <div className="flex items-center gap-2">
                  <HeartPulse className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Blood:</span>
                  <span className="font-medium">{selectedPatient.bloodGroup || 'N/A'}</span>
                </div>
              </div>

              <div className="space-y-2 bg-muted/10 p-4 rounded-xl">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <MapPin className="h-3 w-3" /> Residential Address
                </div>
                <p className="text-sm">{selectedPatient.address}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 border p-4 rounded-xl border-dashed">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase text-muted-foreground">Emergency Contact</p>
                  <p className="text-sm font-semibold">{selectedPatient.emergencyContactName}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase text-muted-foreground">Contact Phone</p>
                  <p className="text-sm font-semibold">{selectedPatient.emergencyContactPhone}</p>
                </div>
              </div>

              {selectedPatient.allergies?.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-destructive">
                    <AlertCircle className="h-3 w-3" /> Known Allergies
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedPatient.allergies.map((a: string, i: number) => (
                      <Badge key={i} variant="outline" className="text-destructive border-destructive/20 bg-destructive/5">
                        {a}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>Close Record</Button>
            <Button onClick={() => { setIsViewDialogOpen(false); handleOpenEdit(selectedPatient); }}>
              Edit Profile
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Details Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
        setIsEditDialogOpen(open);
        if (!open) setSelectedPatient(null);
      }}>
        <DialogContent className="sm:max-w-[600px]">
          <form onSubmit={handleUpdatePatient}>
            <DialogHeader>
              <DialogTitle className="font-headline">Update Patient Profile</DialogTitle>
              <DialogDescription>
                Modify existing patient information in the clinical database.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Full Name</Label>
                  <Input 
                    id="edit-name" 
                    required 
                    value={formData.fullName}
                    onChange={(e) => handleInputChange('fullName', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-phone">Phone Number</Label>
                  <Input 
                    id="edit-phone" 
                    required 
                    value={formData.phoneNumber}
                    onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-gender">Gender</Label>
                  <Select value={formData.gender} onValueChange={(v) => handleInputChange('gender', v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-status">Admission Status</Label>
                  <Select value={formData.admissionStatus} onValueChange={(v) => handleInputChange('admissionStatus', v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OPD">OPD (Outpatient)</SelectItem>
                      <SelectItem value="IPD">IPD (Inpatient)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-allergies">Allergies (comma separated)</Label>
                <Input 
                  id="edit-allergies" 
                  value={formData.allergies}
                  onChange={(e) => handleInputChange('allergies', e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4 border-t pt-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-ecName">Emergency Contact</Label>
                  <Input 
                    id="edit-ecName" 
                    value={formData.emergencyContactName}
                    onChange={(e) => handleInputChange('emergencyContactName', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-ecPhone">Emergency Phone</Label>
                  <Input 
                    id="edit-ecPhone" 
                    value={formData.emergencyContactPhone}
                    onChange={(e) => handleInputChange('emergencyContactPhone', e.target.value)}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>Discard Changes</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save Profile Updates"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
