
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
  ShieldCheck, 
  UserPlus, 
  Search, 
  Filter, 
  Loader2, 
  MoreVertical,
  Mail,
  User,
  Shield,
  CheckCircle2,
  XCircle,
  Phone,
  Users,
  Eye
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
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { useToast } from "@/hooks/use-toast";
import { useFirebase, useCollection, useDoc, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp, query, orderBy, doc } from 'firebase/firestore';
import { ROLE_LABELS, UserRole } from '@/lib/constants';

export default function StaffPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch current user profile to verify admin status
  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userProfile } = useDoc(userProfileRef);

  // Fetch all users - gated by profile
  const usersRef = useMemoFirebase(() => {
    if (!firestore || !user || !userProfile) return null;
    return collection(firestore, 'users');
  }, [firestore, user, userProfile]);

  const sortedUsersQuery = useMemoFirebase(() => {
    if (!usersRef) return null;
    return query(usersRef, orderBy('createdAt', 'desc'));
  }, [usersRef]);

  const { data: staffMembers, isLoading } = useCollection(sortedUsersQuery);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    role: 'nurse' as UserRole,
    phoneNumber: '',
    address: ''
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!usersRef) return;
    setIsSubmitting(true);

    const newStaffData = {
      fullName: formData.fullName,
      email: formData.email,
      role: formData.role,
      phoneNumber: formData.phoneNumber,
      address: formData.address,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    addDocumentNonBlocking(usersRef, newStaffData)
      .then(() => {
        setIsSubmitting(false);
        setIsAddDialogOpen(false);
        setFormData({
          fullName: '',
          email: '',
          role: 'nurse',
          phoneNumber: '',
          address: ''
        });
        toast({
          title: "Staff Member Added",
          description: `${formData.fullName} has been registered as a ${ROLE_LABELS[formData.role]}.`,
        });
      });
  };

  const toggleStaffStatus = (staff: any) => {
    if (!firestore) return;
    const staffRef = doc(firestore, 'users', staff.id);
    const newStatus = !staff.isActive;
    
    updateDocumentNonBlocking(staffRef, { 
      isActive: newStatus,
      updatedAt: serverTimestamp() 
    });

    toast({
      title: newStatus ? "Staff Activated" : "Staff Deactivated",
      description: `${staff.fullName}'s account status has been updated.`,
    });
  };

  const handleOpenView = (staff: any) => {
    setSelectedStaff(staff);
    // Use timeout to prevent focus collision between dropdown and dialog
    setTimeout(() => {
      setIsViewDialogOpen(true);
    }, 100);
  };

  const filteredStaff = (staffMembers || []).filter(staff => {
    const matchesSearch = staff.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          staff.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || staff.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const displayUser = {
    name: userProfile?.fullName || user?.email?.split('@')[0] || "Administrator",
    role: (userProfile?.role as UserRole) || "admin",
  };

  return (
    <DashboardShell user={displayUser}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline text-primary">Staff Administration</h1>
            <p className="text-muted-foreground">Manage user accounts, clinical roles, and system permissions.</p>
          </div>
          
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 shadow-md">
                <UserPlus className="mr-2 h-4 w-4" /> Add New Staff
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[550px]">
              <form onSubmit={handleAddStaff}>
                <DialogHeader>
                  <DialogTitle className="font-headline">Register Staff Member</DialogTitle>
                  <DialogDescription>
                    Create a new staff profile and assign administrative or clinical roles.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right text-sm">Full Name</Label>
                    <Input 
                      id="name" 
                      placeholder="e.g. Sarah Mitchell" 
                      className="col-span-3" 
                      required 
                      value={formData.fullName}
                      onChange={(e) => handleInputChange('fullName', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="email" className="text-right text-sm">Work Email</Label>
                    <Input 
                      id="email" 
                      type="email"
                      placeholder="s.mitchell@hospital.com" 
                      className="col-span-3" 
                      required 
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="role" className="text-right text-sm">Clinical Role</Label>
                    <Select 
                      value={formData.role} 
                      onValueChange={(value) => handleInputChange('role', value)}
                      required
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Assign role" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(ROLE_LABELS).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="phone" className="text-right text-sm">Contact #</Label>
                    <Input 
                      id="phone" 
                      placeholder="555-0199" 
                      className="col-span-3" 
                      value={formData.phoneNumber}
                      onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Complete Registration"
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name or email..." 
              className="pl-10 bg-card" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-full md:w-[200px] bg-card">
              <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Personnel</SelectItem>
              {Object.entries(ROLE_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Staff Table */}
        <Card className="border-none shadow-sm overflow-hidden">
          <CardHeader className="bg-primary/5 pb-4">
            <CardTitle className="text-lg font-headline flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" /> Personnel Directory
            </CardTitle>
            <CardDescription>A complete list of all authorized hospital staff and their system roles.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead>Staff Member</TableHead>
                  <TableHead>Assigned Role</TableHead>
                  <TableHead>Contact Info</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span className="text-xs text-muted-foreground">Synchronizing staff records...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredStaff.length > 0 ? (
                  filteredStaff.map((staff) => (
                    <TableRow key={staff.id} className="group hover:bg-muted/10 transition-colors">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                            {staff.fullName?.[0] || 'S'}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-semibold text-foreground">{staff.fullName}</span>
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1 uppercase tracking-tight font-bold">
                              {staff.id.slice(0, 8)}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Shield className="h-3 w-3 text-primary/60" />
                          <span className="text-sm font-medium">{ROLE_LABELS[staff.role as UserRole] || staff.role}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Mail className="h-3 w-3" /> {staff.email}
                          </div>
                          {staff.phoneNumber && (
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Phone className="h-3 w-3" /> {staff.phoneNumber}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {staff.isActive !== false ? (
                          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 flex items-center gap-1 h-6">
                            <CheckCircle2 className="h-3 w-3" /> Active
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground flex items-center gap-1 h-6">
                            <XCircle className="h-3 w-3" /> Inactive
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => handleOpenView(staff)} className="text-xs font-medium cursor-pointer">
                              <Eye className="mr-2 h-3 w-3 text-primary" /> View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => toggleStaffStatus(staff)} className="text-xs font-medium cursor-pointer">
                              {staff.isActive !== false ? (
                                <><XCircle className="mr-2 h-3 w-3 text-destructive" /> Deactivate Account</>
                              ) : (
                                <><CheckCircle2 className="mr-2 h-3 w-3 text-primary" /> Activate Account</>
                              )}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center">
                      <div className="flex flex-col items-center justify-center text-muted-foreground gap-2">
                        <Users className="h-8 w-8 opacity-20" />
                        <p className="italic">No staff members found matching your criteria.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Staff View Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle className="font-headline flex items-center gap-2 text-primary">
              <ShieldCheck className="h-5 w-5" /> Personnel Profile
            </DialogTitle>
            <DialogDescription>
              Internal staff record details and system status.
            </DialogDescription>
          </DialogHeader>
          {selectedStaff && (
            <div className="space-y-6 py-4">
              <div className="flex items-center gap-4 bg-muted/20 p-4 rounded-xl border border-primary/10">
                <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-2xl">
                  {selectedStaff.fullName?.[0]}
                </div>
                <div>
                  <h3 className="font-bold text-lg">{selectedStaff.fullName}</h3>
                  <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
                    {ROLE_LABELS[selectedStaff.role as UserRole]}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 text-sm">
                <div className="flex items-center justify-between p-3 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="h-4 w-4" />
                    <span>Work Email</span>
                  </div>
                  <span className="font-medium">{selectedStaff.email}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="h-4 w-4" />
                    <span>Contact #</span>
                  </div>
                  <span className="font-medium">{selectedStaff.phoneNumber || 'Not provided'}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Shield className="h-4 w-4" />
                    <span>System ID</span>
                  </div>
                  <span className="font-mono text-xs">{selectedStaff.id}</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/10 border border-dashed">
                <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Current Status</span>
                {selectedStaff.isActive !== false ? (
                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">Active Duty</Badge>
                ) : (
                  <Badge variant="destructive" className="bg-red-100 text-red-700 border-red-200">Inactive / Suspended</Badge>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>Close Record</Button>
            <Button 
              variant={selectedStaff?.isActive !== false ? "destructive" : "default"}
              onClick={() => {
                toggleStaffStatus(selectedStaff);
                setIsViewDialogOpen(false);
              }}
            >
              {selectedStaff?.isActive !== false ? "Suspend Access" : "Restore Access"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
