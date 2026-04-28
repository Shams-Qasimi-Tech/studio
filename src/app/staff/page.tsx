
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
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';

export default function StaffPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRTL = language === 'fa';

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
          title: t.staffMemberAdded,
          description: `${formData.fullName} ${t.registeredAs} ${t[formData.role as keyof typeof t] || formData.role}.`,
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
      title: newStatus ? t.staffActivated : t.staffDeactivated,
      description: `${staff.fullName}: ${t.accountStatusUpdated}`,
    });
  };

  const handleOpenView = (staff: any) => {
    setSelectedStaff(staff);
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
    name: userProfile?.fullName || user?.email?.split('@')[0] || (isRTL ? "مدیر" : "Administrator"),
    role: (userProfile?.role as UserRole) || "admin",
  };

  return (
    <DashboardShell user={displayUser}>
      <div className="flex flex-col gap-6">
        <div className={cn("flex flex-col gap-2 md:flex-row md:items-center md:justify-between", isRTL ? "md:flex-row-reverse" : "")}>
          <div className={isRTL ? "text-right" : ""}>
            <h1 className="text-3xl font-bold tracking-tight font-headline text-primary">{t.staffAdministration}</h1>
            <p className="text-muted-foreground">{t.manageUserAccounts}</p>
          </div>
          
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 shadow-md">
                <UserPlus className={cn("h-4 w-4", isRTL ? "ml-2" : "mr-2")} /> {t.addNewStaff}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[550px]">
              <form onSubmit={handleAddStaff}>
                <DialogHeader className={isRTL ? "text-right" : ""}>
                  <DialogTitle className="font-headline">{t.registerStaffMember}</DialogTitle>
                  <DialogDescription>
                    {t.createStaffProfile}
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className={cn("grid grid-cols-4 items-center gap-4", isRTL ? "flex-row-reverse" : "")}>
                    <Label htmlFor="name" className={cn("text-sm", isRTL ? "text-left" : "text-right")}>{t.fullName}</Label>
                    <Input 
                      id="name" 
                      placeholder={isRTL ? "مثلاً: سارا احمدی" : "e.g. Sarah Mitchell"} 
                      className={cn("col-span-3", isRTL ? "text-right" : "")} 
                      required 
                      value={formData.fullName}
                      onChange={(e) => handleInputChange('fullName', e.target.value)}
                    />
                  </div>
                  <div className={cn("grid grid-cols-4 items-center gap-4", isRTL ? "flex-row-reverse" : "")}>
                    <Label htmlFor="email" className={cn("text-sm", isRTL ? "text-left" : "text-right")}>{t.workEmail}</Label>
                    <Input 
                      id="email" 
                      type="email"
                      placeholder="s.mitchell@hospital.com" 
                      className={cn("col-span-3", isRTL ? "text-right" : "")} 
                      required 
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                    />
                  </div>
                  <div className={cn("grid grid-cols-4 items-center gap-4", isRTL ? "flex-row-reverse" : "")}>
                    <Label htmlFor="role" className={cn("text-sm", isRTL ? "text-left" : "text-right")}>{t.clinicalRole}</Label>
                    <Select 
                      value={formData.role} 
                      onValueChange={(value) => handleInputChange('role', value)}
                      required
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder={t.assignRole} />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(ROLE_LABELS).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{t[value as keyof typeof t] || label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className={cn("grid grid-cols-4 items-center gap-4", isRTL ? "flex-row-reverse" : "")}>
                    <Label htmlFor="phone" className={cn("text-sm", isRTL ? "text-left" : "text-right")}>{t.contactHash}</Label>
                    <Input 
                      id="phone" 
                      placeholder="555-0199" 
                      className={cn("col-span-3", isRTL ? "text-right" : "")} 
                      value={formData.phoneNumber}
                      onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter className={isRTL ? "flex-row-reverse" : ""}>
                  <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>{t.cancel}</Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className={cn("h-4 w-4 animate-spin", isRTL ? "ml-2" : "mr-2")} />
                        {t.saving}
                      </>
                    ) : (
                      t.completeRegistration
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <div className={cn("flex flex-col gap-4 md:flex-row md:items-center", isRTL ? "md:flex-row-reverse" : "")}>
          <div className="relative flex-1">
            <Search className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
            <Input 
              placeholder={t.searchByNameEmail} 
              className={cn("bg-card", isRTL ? "pr-10 text-right" : "pl-10")} 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className={cn("w-full md:w-[200px] bg-card", isRTL ? "flex-row-reverse" : "")}>
              <Filter className={cn("h-4 w-4 text-muted-foreground", isRTL ? "ml-2" : "mr-2")} />
              <SelectValue placeholder={t.allRoles} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.allPersonnel}</SelectItem>
              {Object.entries(ROLE_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>{t[value as keyof typeof t] || label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Staff Table */}
        <Card className="border-none shadow-sm overflow-hidden">
          <CardHeader className={cn("bg-primary/5 pb-4", isRTL ? "text-right" : "")}>
            <CardTitle className={cn("text-lg font-headline flex items-center gap-2", isRTL ? "flex-row-reverse" : "")}>
              <ShieldCheck className="h-5 w-5 text-primary" /> {t.personnelDirectory}
            </CardTitle>
            <CardDescription>{t.personnelDescription}</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.staffMember}</TableHead>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.assignedRole}</TableHead>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.contactInfo}</TableHead>
                  <TableHead className={isRTL ? "text-right" : ""}>{t.status}</TableHead>
                  <TableHead className={isRTL ? "text-left" : "text-right"}>{t.actions}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span className="text-xs text-muted-foreground">{t.synchronizingStaff}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredStaff.length > 0 ? (
                  filteredStaff.map((staff) => (
                    <TableRow key={staff.id} className="group hover:bg-muted/10 transition-colors">
                      <TableCell className={isRTL ? "text-right" : ""}>
                        <div className={cn("flex items-center gap-3", isRTL ? "flex-row-reverse" : "")}>
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                            {staff.fullName?.[0] || 'S'}
                          </div>
                          <div className={cn("flex flex-col", isRTL ? "text-right" : "text-start")}>
                            <span className="font-semibold text-foreground">{staff.fullName}</span>
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1 uppercase tracking-tight font-bold">
                              {staff.id.slice(0, 8)}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className={isRTL ? "text-right" : ""}>
                        <div className={cn("flex items-center gap-2", isRTL ? "flex-row-reverse" : "")}>
                          <Shield className="h-3 w-3 text-primary/60" />
                          <span className="text-sm font-medium">{t[staff.role as keyof typeof t] || ROLE_LABELS[staff.role as UserRole] || staff.role}</span>
                        </div>
                      </TableCell>
                      <TableCell className={isRTL ? "text-right" : ""}>
                        <div className={cn("flex flex-col gap-1", isRTL ? "items-end" : "")}>
                          <div className={cn("flex items-center gap-2 text-xs text-muted-foreground", isRTL ? "flex-row-reverse" : "")}>
                            <Mail className="h-3 w-3" /> {staff.email}
                          </div>
                          {staff.phoneNumber && (
                            <div className={cn("flex items-center gap-2 text-xs text-muted-foreground", isRTL ? "flex-row-reverse" : "")}>
                              <Phone className="h-3 w-3" /> {staff.phoneNumber}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className={isRTL ? "text-right" : ""}>
                        {staff.isActive !== false ? (
                          <Badge className={cn("bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 flex items-center gap-1 px-2 py-1 h-auto min-h-[1.5rem]", isRTL ? "flex-row-reverse" : "")}>
                            <CheckCircle2 className="h-3 w-3" /> {t.activeDuty}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className={cn("text-muted-foreground flex items-center gap-1 px-2 py-1 h-auto min-h-[1.5rem]", isRTL ? "flex-row-reverse" : "")}>
                            <XCircle className="h-3 w-3" /> {t.inactiveSuspended}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className={isRTL ? "text-left" : "text-right"}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align={isRTL ? "start" : "end"}>
                            <DropdownMenuItem onSelect={() => handleOpenView(staff)} className={cn("text-xs font-medium cursor-pointer", isRTL ? "flex-row-reverse" : "")}>
                              <Eye className={cn("h-3 w-3 text-primary", isRTL ? "ml-2" : "mr-2")} /> {t.viewDetails}
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => toggleStaffStatus(staff)} className={cn("text-xs font-medium cursor-pointer", isRTL ? "flex-row-reverse" : "")}>
                              {staff.isActive !== false ? (
                                <><XCircle className={cn("h-3 w-3 text-destructive", isRTL ? "ml-2" : "mr-2")} /> {t.deactivateAccount}</>
                              ) : (
                                <><CheckCircle2 className={cn("h-3 w-3 text-primary", isRTL ? "ml-2" : "mr-2")} /> {t.activateAccount}</>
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
                        <p className="italic">{t.noStaffFound}</p>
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
          <DialogHeader className={isRTL ? "text-right" : ""}>
            <DialogTitle className={cn("font-headline flex items-center gap-2 text-primary", isRTL ? "flex-row-reverse" : "")}>
              <ShieldCheck className="h-5 w-5 text-primary" /> {t.personnelProfile}
            </DialogTitle>
            <DialogDescription>
              {t.internalStaffRecord}
            </DialogDescription>
          </DialogHeader>
          {selectedStaff && (
            <div className="space-y-6 py-4">
              <div className={cn("flex items-center gap-4 bg-muted/20 p-4 rounded-xl border border-primary/10", isRTL ? "flex-row-reverse" : "")}>
                <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-2xl">
                  {selectedStaff.fullName?.[0]}
                </div>
                <div className={isRTL ? "text-right" : ""}>
                  <h3 className="font-bold text-lg">{selectedStaff.fullName}</h3>
                  <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
                    {t[selectedStaff.role as keyof typeof t] || ROLE_LABELS[selectedStaff.role as UserRole] || selectedStaff.role}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 text-sm">
                <div className={cn("flex items-center justify-between p-3 rounded-lg border bg-card", isRTL ? "flex-row-reverse" : "")}>
                  <div className={cn("flex items-center gap-2 text-muted-foreground", isRTL ? "flex-row-reverse" : "")}>
                    <Mail className="h-4 w-4" />
                    <span>{t.workEmail}</span>
                  </div>
                  <span className="font-medium">{selectedStaff.email}</span>
                </div>
                <div className={cn("flex items-center justify-between p-3 rounded-lg border bg-card", isRTL ? "flex-row-reverse" : "")}>
                  <div className={cn("flex items-center gap-2 text-muted-foreground", isRTL ? "flex-row-reverse" : "")}>
                    <Phone className="h-4 w-4" />
                    <span>{t.contactHash}</span>
                  </div>
                  <span className="font-medium">{selectedStaff.phoneNumber || (isRTL ? "ارائه نشده" : "Not provided")}</span>
                </div>
                <div className={cn("flex items-center justify-between p-3 rounded-lg border bg-card", isRTL ? "flex-row-reverse" : "")}>
                  <div className={cn("flex items-center gap-2 text-muted-foreground", isRTL ? "flex-row-reverse" : "")}>
                    <Shield className="h-4 w-4" />
                    <span>{t.systemId}</span>
                  </div>
                  <span className="font-mono text-xs">{selectedStaff.id}</span>
                </div>
              </div>

              <div className={cn("flex items-center justify-between p-4 rounded-xl bg-muted/10 border border-dashed", isRTL ? "flex-row-reverse" : "")}>
                <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{t.currentStatus}</span>
                {selectedStaff.isActive !== false ? (
                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">{t.activeDuty}</Badge>
                ) : (
                  <Badge variant="destructive" className="bg-red-100 text-red-700 border-red-200">{t.inactiveSuspended}</Badge>
                )}
              </div>
            </div>
          )}
          <DialogFooter className={isRTL ? "flex-row-reverse" : ""}>
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>{t.closeRecord}</Button>
            <Button 
              variant={selectedStaff?.isActive !== false ? "destructive" : "default"}
              onClick={() => {
                toggleStaffStatus(selectedStaff);
                setIsViewDialogOpen(false);
              }}
            >
              {selectedStaff?.isActive !== false ? t.suspendAccess : t.restoreAccess}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
