
"use client"

import React, { useState, useEffect, useRef, useMemo } from 'react';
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
  ChevronLeft,
  Lock
} from 'lucide-react';
import { useFirebase, useDoc, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { doc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useTheme } from '@/components/theme-context';
import { ROLE_LABELS, UserRole } from '@/lib/constants';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

const STAFF_ROLES = ['admin', 'doctor', 'receptionist', 'nurse', 'pharmacist', 'lab-technician', 'accountant'];

export default function SettingsPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const { t, language } = useLanguage();
  const searchParams = useSearchParams();
  const router = useRouter();
  const hasInitialized = useRef(false);
  
  const isRTL = language === 'fa';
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
    if (!userDocRef || !user || !firestore) return;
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
    
    // Also update role lookup if needed (only for staff roles)
    if (formData.role && STAFF_ROLES.includes(formData.role)) {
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
        title: t.profileUpdatedTitle,
        description: t.profileUpdatedDesc,
      });
    }, 800);
  };

  const displayUser = useMemo(() => ({
    name: userProfile?.fullName || user?.email?.split('@')[0] || "Staff User",
    role: (userProfile?.role as UserRole) || "patient",
    avatar: `https://picsum.photos/seed/${user?.uid}/100/100`
  }), [userProfile?.fullName, userProfile?.role, user?.email, user?.uid]);

  const isAdmin = userProfile?.role === 'admin';

  return (
    <DashboardShell user={displayUser}>
      <div className="flex flex-col gap-6">
        <div className={cn("flex flex-col gap-4", isRTL ? "text-right" : "")}>
          <Button 
            variant="ghost" 
            size="sm" 
            className={cn("w-fit text-muted-foreground hover:text-primary", isRTL ? "-mr-2 flex-row-reverse" : "-ml-2")}
            onClick={() => router.back()}
          >
            <ChevronLeft className={cn("h-4 w-4", isRTL ? "ml-2 rotate-180" : "mr-2")} /> {t.backToPrevious}
          </Button>
          
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">{t.settings}</h1>
            <p className="text-muted-foreground">{t.manageAccountPrefs}</p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full" dir={isRTL ? "rtl" : "ltr"}>
          <TabsList className={cn("grid w-full grid-cols-4 lg:w-[600px]", isRTL ? "flex-row-reverse" : "")}>
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <User className="h-4 w-4" /> {t.profile}
            </TabsTrigger>
            <TabsTrigger value="system" className="flex items-center gap-2">
              <Settings className="h-4 w-4" /> {t.system}
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="h-4 w-4" /> {t.alerts}
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Shield className="h-4 w-4" /> {t.security}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="mt-6">
            <Card>
              <CardHeader className={isRTL ? "text-right" : ""}>
                <CardTitle className="font-headline">{t.personalInfo}</CardTitle>
                <CardDescription>
                  {t.updateContactDetails}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {isLoading && !hasInitialized.current ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className={cn("space-y-2", isRTL ? "text-right" : "")}>
                      <Label htmlFor="name">{t.fullName}</Label>
                      <Input 
                        id="name" 
                        value={formData.fullName} 
                        onChange={(e) => handleInputChange('fullName', e.target.value)}
                        placeholder="Dr. John Doe"
                        className={isRTL ? "text-right" : ""}
                      />
                    </div>
                    <div className={cn("space-y-2", isRTL ? "text-right" : "")}>
                      <Label htmlFor="email">{t.emailAddress}</Label>
                      <Input 
                        id="email" 
                        value={formData.email} 
                        onChange={(e) => handleInputChange('email', e.target.value)}
                        placeholder="name@hospital.com"
                        className={isRTL ? "text-right" : ""}
                      />
                    </div>
                    <div className={cn("space-y-2", isRTL ? "text-right" : "")}>
                      <Label htmlFor="role" className="flex items-center gap-2">
                        {t.clinicalRole}
                        {!isAdmin && <Lock className="h-3 w-3 text-muted-foreground" />}
                      </Label>
                      {isAdmin ? (
                        <Select 
                          value={formData.role} 
                          onValueChange={(value) => handleInputChange('role', value)}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder={t.selectRole} />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(ROLE_LABELS).map(([value, label]) => (
                              <SelectItem key={value} value={value}>
                                {t[value as keyof typeof t] || label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className={cn("flex h-10 w-full items-center rounded-md border border-input bg-muted px-3 py-2 text-sm", isRTL ? "justify-end" : "justify-start")}>
                          <Badge variant="outline" className="bg-background">
                            {t[formData.role as keyof typeof t] || (formData.role && ROLE_LABELS[formData.role as UserRole]) || 'N/A'}
                          </Badge>
                        </div>
                      )}
                    </div>
                    <div className={cn("space-y-2", isRTL ? "text-right" : "")}>
                      <Label htmlFor="phone">{t.phoneNumber}</Label>
                      <Input 
                        id="phone" 
                        value={formData.phoneNumber} 
                        onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                        placeholder="+1 (555) 000-0000"
                        className={isRTL ? "text-right" : ""}
                      />
                    </div>
                    <div className={cn("space-y-2 md:col-span-2", isRTL ? "text-right" : "")}>
                      <Label htmlFor="address">{t.address}</Label>
                      <Input 
                        id="address" 
                        value={formData.address} 
                        onChange={(e) => handleInputChange('address', e.target.value)}
                        placeholder="123 Medical Plaza, Health City"
                        className={isRTL ? "text-right" : ""}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
              <CardFooter className={cn("border-t px-6 py-4", isRTL ? "flex-row-reverse" : "")}>
                <Button onClick={handleSaveProfile} disabled={isSaving || (isLoading && !hasInitialized.current)}>
                  {isSaving ? <Loader2 className={cn("h-4 w-4 animate-spin", isRTL ? "ml-2" : "mr-2")} /> : <Save className={cn("h-4 w-4", isRTL ? "ml-2" : "mr-2")} />}
                  {t.saveProfile}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          <TabsContent value="system" className="mt-6">
            <Card>
              <CardHeader className={isRTL ? "text-right" : ""}>
                <CardTitle className="font-headline">{t.appearanceAndSystem}</CardTitle>
                <CardDescription>
                  {t.globalSettings}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className={cn("flex flex-col gap-4", isRTL ? "text-right" : "")}>
                  <Label>{t.interfaceTheme}</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <Button 
                      variant={theme === 'light' ? 'default' : 'outline'} 
                      className="h-20 flex flex-col gap-2"
                      onClick={() => theme !== 'light' && toggleTheme()}
                    >
                      <Sun className="h-5 w-5" />
                      <span>{t.lightMode}</span>
                    </Button>
                    <Button 
                      variant={theme === 'dark' ? 'default' : 'outline'} 
                      className="h-20 flex flex-col gap-2"
                      onClick={() => theme !== 'dark' && toggleTheme()}
                    >
                      <Moon className="h-5 w-5" />
                      <span>{t.darkMode}</span>
                    </Button>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className={cn("space-y-2", isRTL ? "text-right" : "")}>
                    <Label htmlFor="hospital">{t.hospitalName}</Label>
                    <div className="relative">
                      <Globe className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                      <Input 
                        id="hospital" 
                        className={isRTL ? "pr-10 text-right" : "pl-10"}
                        value={formData.hospitalName} 
                        onChange={(e) => handleInputChange('hospitalName', e.target.value)}
                      />
                    </div>
                  </div>
                  <div className={cn("space-y-2", isRTL ? "text-right" : "")}>
                    <Label htmlFor="timezone">{t.systemTimezone}</Label>
                    <div className="relative">
                      <Clock className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                      <Input 
                        id="timezone" 
                        className={isRTL ? "pr-10 text-right" : "pl-10"}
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
              <CardHeader className={isRTL ? "text-right" : ""}>
                <CardTitle className="font-headline">{t.notificationPrefs}</CardTitle>
                <CardDescription>{t.chooseNotifications}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { title: t.reminder_title, desc: t.reminder_desc },
                    { title: t.lab_ready_title, desc: t.lab_ready_desc },
                    { title: t.stock_alert_title, desc: t.stock_alert_desc },
                    { title: t.admission_update_title, desc: t.admission_update_desc }
                  ].map((item, i) => (
                    <div key={i} className={cn("flex items-center justify-between p-3 rounded-lg border bg-muted/20", isRTL ? "flex-row-reverse" : "")}>
                      <div className={isRTL ? "text-right" : ""}>
                        <p className="font-medium text-sm">{item.title}</p>
                        <p className="text-xs text-muted-foreground">{item.desc}</p>
                      </div>
                      <Button variant="outline" size="sm">{t.enabled}</Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="mt-6">
            <Card>
              <CardHeader className={isRTL ? "text-right" : ""}>
                <CardTitle className="font-headline">{t.securityAndAccess}</CardTitle>
                <CardDescription>{t.managePassword}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className={cn("p-4 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-900/30 text-yellow-800 dark:text-yellow-200 text-sm", isRTL ? "text-right" : "")}>
                  <strong>{t.demoNotice}</strong>
                </div>
                <div className={cn("flex flex-col gap-2", isRTL ? "items-end" : "")}>
                  <Button variant="outline" disabled className="w-fit">{t.changePassword}</Button>
                  <Button variant="outline" disabled className="w-fit">{t.enable2FA}</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardShell>
  );
}
