
"use client"

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription,
  CardFooter
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  Settings, 
  User, 
  Bell, 
  Shield, 
  Loader2, 
  Save,
  Globe,
  Clock,
  Moon,
  Sun,
  ChevronLeft
} from 'lucide-react';
import { useFirebase, useDoc, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { doc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useTheme } from '@/components/theme-context';
import { ROLE_LABELS, UserRole } from '@/lib/constants';

export default function SettingsPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const searchParams = useSearchParams();
  const router = useRouter();
  const hasInitialized = useRef(false);
  
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'profile');

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userProfile, isLoading } = useDoc(userDocRef);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    role: '' as UserRole | '',
    phoneNumber: '',
    address: '',
    hospitalName: 'SahetMand General Hospital',
    timezone: 'UTC-5 (Eastern Time)'
  });

  const [isSaving, setIsSaving] = useState(false);

  // Initialize form data only once when profile is loaded
  useEffect(() => {
    if (userProfile && !hasInitialized.current) {
      setFormData(prev => ({
        ...prev,
        fullName: userProfile.fullName || '',
        email: userProfile.email || user?.email || '',
        role: userProfile.role || '',
        phoneNumber: userProfile.phoneNumber || '',
        address: userProfile.address || ''
      }));
      hasInitialized.current = true;
    }
  }, [userProfile, user]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveProfile = () => {
    if (!userDocRef || !user) return;
    setIsSaving(true);

    const updates = {
      fullName: formData.fullName,
      email: formData.email,
      role: formData.role,
      phoneNumber: formData.phoneNumber,
      address: formData.address,
      updatedAt: serverTimestamp(),
    };

    setDocumentNonBlocking(userDocRef, updates, { merge: true });
    
    // Also update role lookup if needed (simulation)
    if (formData.role) {
      const roleCollection = formData.role === 'doctor' ? 'doctors' : `roles_${formData.role.replace('-', '_')}`;
      const roleRef = doc(firestore, roleCollection, user.uid);
      setDocumentNonBlocking(roleRef, { 
        id: user.uid, 
        role: formData.role, 
        fullName: formData.fullName,
        updatedAt: serverTimestamp() 
      }, { merge: true });
    }
    
    setTimeout(() => {
      setIsSaving(false);
      toast({
        title: "Profile Updated",
        description: "Your changes have been saved to your clinical profile.",
      });
    }, 800);
  };

  const displayUser = {
    name: userProfile?.fullName || user?.email?.split('@')[0] || "Staff User",
    role: (userProfile?.role as UserRole) || "admin",
    avatar: `https://picsum.photos/seed/${user?.uid}/100/100`
  };

  return (
    <DashboardShell user={displayUser}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4">
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-fit -ml-2 text-muted-foreground hover:text-primary"
            onClick={() => router.back()}
          >
            <ChevronLeft className="mr-2 h-4 w-4" /> Back to Previous Page
          </Button>
          
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Settings</h1>
            <p className="text-muted-foreground">Manage your account preferences and system configuration.</p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 lg:w-[600px]">
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <User className="h-4 w-4" /> Profile
            </TabsTrigger>
            <TabsTrigger value="system" className="flex items-center gap-2">
              <Settings className="h-4 w-4" /> System
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="h-4 w-4" /> Alerts
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Shield className="h-4 w-4" /> Security
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-headline">Personal Information</CardTitle>
                <CardDescription>
                  Update your contact details, clinical role, and display name.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {isLoading && !hasInitialized.current ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input 
                        id="name" 
                        value={formData.fullName} 
                        onChange={(e) => handleInputChange('fullName', e.target.value)}
                        placeholder="Dr. John Doe"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input 
                        id="email" 
                        value={formData.email} 
                        onChange={(e) => handleInputChange('email', e.target.value)}
                        placeholder="name@hospital.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="role">Clinical Role</Label>
                      <Select 
                        value={formData.role} 
                        onValueChange={(value) => handleInputChange('role', value)}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select your role" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(ROLE_LABELS).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input 
                        id="phone" 
                        value={formData.phoneNumber} 
                        onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                        placeholder="+1 (555) 000-0000"
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="address">Physical Address</Label>
                      <Input 
                        id="address" 
                        value={formData.address} 
                        onChange={(e) => handleInputChange('address', e.target.value)}
                        placeholder="123 Medical Plaza, Health City"
                      />
                    </div>
                  </div>
                )}
              </CardContent>
              <CardFooter className="border-t px-6 py-4">
                <Button onClick={handleSaveProfile} disabled={isSaving || (isLoading && !hasInitialized.current)}>
                  {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Save Profile Changes
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          <TabsContent value="system" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-headline">Appearance & System</CardTitle>
                <CardDescription>
                  Global settings for your SahetMand experience.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex flex-col gap-4">
                  <Label>Interface Theme</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <Button 
                      variant={theme === 'light' ? 'default' : 'outline'} 
                      className="h-20 flex flex-col gap-2"
                      onClick={() => theme !== 'light' && toggleTheme()}
                    >
                      <Sun className="h-5 w-5" />
                      <span>Light Mode</span>
                    </Button>
                    <Button 
                      variant={theme === 'dark' ? 'default' : 'outline'} 
                      className="h-20 flex flex-col gap-2"
                      onClick={() => theme !== 'dark' && toggleTheme()}
                    >
                      <Moon className="h-5 w-5" />
                      <span>Dark Mode</span>
                    </Button>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="hospital">Hospital Name</Label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="hospital" 
                        className="pl-10"
                        value={formData.hospitalName} 
                        onChange={(e) => handleInputChange('hospitalName', e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="timezone">System Timezone</Label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="timezone" 
                        className="pl-10"
                        value={formData.timezone} 
                        onChange={(e) => handleInputChange('timezone', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-headline">Notification Preferences</CardTitle>
                <CardDescription>Choose how you want to be notified about hospital activities.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { title: "Appointment Reminders", desc: "Get notified 1 hour before scheduled appointments." },
                    { title: "Lab Results Ready", desc: "Notification when new laboratory reports are uploaded." },
                    { title: "Low Stock Alerts", desc: "Alerts when pharmacy items fall below threshold." },
                    { title: "Admission Updates", desc: "Receive notifications about patient transfers or discharges." }
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
                      <div>
                        <p className="font-medium text-sm">{item.title}</p>
                        <p className="text-xs text-muted-foreground">{item.desc}</p>
                      </div>
                      <Button variant="outline" size="sm">Enabled</Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-headline">Security & Access</CardTitle>
                <CardDescription>Manage password and authentication settings.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-900/30 text-yellow-800 dark:text-yellow-200 text-sm">
                  <strong>Demo Mode Notice:</strong> Password changes are disabled for anonymous demo accounts.
                </div>
                <div className="flex flex-col gap-2">
                  <Button variant="outline" disabled className="w-fit">Change Password</Button>
                  <Button variant="outline" disabled className="w-fit">Enable 2FA Authentication</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardShell>
  );
}
