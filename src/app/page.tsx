
"use client"

import React, { useState, useEffect } from 'react';
import { Activity, Mail, Lock, Loader2, UserCircle, AlertCircle, UserPlus, LogIn, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore, useUser } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { UserRole, ROLE_LABELS } from '@/lib/constants';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';

export default function AuthPage() {
  const { t, language } = useLanguage();
  const { user: authUser, isUserLoading } = useUser();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loginRole, setLoginRole] = useState<UserRole>('doctor');
  const [registerRole, setRegisterRole] = useState<UserRole>('patient');
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('login');
  
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();

  const isRTL = language === 'fa';

  // Redirect logic: only if logged in and profile exists
  useEffect(() => {
    if (authUser && !loading && !error) {
      const checkProfileAndRedirect = async () => {
        try {
          const userRef = doc(firestore, 'users', authUser.uid);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            router.push('/dashboard');
          }
        } catch (e) {
          // Silently wait
        }
      };
      checkProfileAndRedirect();
    }
  }, [authUser, firestore, router, loading, error]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !loginRole) {
      setError(t.fillAllFields);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      const userRef = doc(firestore, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        await signOut(auth);
        setError(language === 'fa' 
          ? "حساب کاربری یافت شد اما پروفایل ثبت نشده است. لطفاً ثبت‌نام کنید." 
          : "Account found but no clinical profile registered. Please register first.");
        setLoading(false);
        return;
      }

      const profileData = userSnap.data();
      // Check if selected login role matches registered profile role
      if (profileData.role !== loginRole) {
        await signOut(auth);
        setError(language === 'fa'
          ? `نقش انتخاب شده با پروفایل شما مطابقت ندارد. شما به عنوان ${t[profileData.role as keyof typeof t] || profileData.role} ثبت شده‌اید.`
          : `Selected role does not match your profile. You are registered as a ${t[profileData.role as keyof typeof t] || ROLE_LABELS[profileData.role as UserRole]}.`);
        setLoading(false);
        return;
      }

      router.push('/dashboard');
    } catch (err: any) {
      setError(t.invalidCredentials);
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !fullName || !registerRole) {
      setError(t.fillAllFields);
      return;
    }

    if (password.length < 6) {
      setError(t.weakPassword);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      const userRef = doc(firestore, 'users', user.uid);
      
      const userData = {
        id: user.uid,
        email: user.email,
        fullName: fullName,
        role: registerRole,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      // Create primary user profile
      await setDoc(userRef, userData, { merge: true });

      // Role-specific initialization
      if (registerRole === 'doctor') {
        const roleRef = doc(firestore, 'doctors', user.uid);
        await setDoc(roleRef, {
          id: user.uid,
          userId: user.uid,
          fullName: fullName,
          specialization: "General Medicine",
          contactNumber: "Pending",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }, { merge: true });
      } else if (registerRole === 'patient') {
        const roleRef = doc(firestore, 'patients', user.uid);
        await setDoc(roleRef, {
          id: user.uid,
          fullName: fullName,
          phoneNumber: "Pending",
          gender: "other",
          admissionStatus: "OPD",
          address: "Not Provided",
          emergencyContactName: "Not Provided",
          emergencyContactPhone: "Not Provided",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }, { merge: true });
      } else {
        const roleCollection = `roles_${registerRole.replace('-', '_')}`;
        const roleRef = doc(firestore, roleCollection, user.uid);
        await setDoc(roleRef, userData, { merge: true });
      }

      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || "Registration failed.");
      setLoading(false);
    }
  };

  const registrationRoles: UserRole[] = ['doctor', 'accountant', 'patient'];
  const loginRoles: UserRole[] = ['admin', 'doctor', 'receptionist', 'patient'];

  if (isUserLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-sm font-medium text-muted-foreground">SahetMand Portal Initialization...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex min-h-screen items-center justify-center bg-background p-4", isRTL ? "font-farsi" : "")}>
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center justify-center space-y-2 text-center">
          <div className="rounded-2xl bg-primary p-3 shadow-lg">
            <Activity className="h-10 w-10 text-primary-foreground" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-primary font-headline">SahetMand</h1>
          <p className="text-muted-foreground">{language === 'fa' ? "پلتفرم مدیریت سلامت" : "Integrated Health Platform"}</p>
        </div>

        <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setError(null); }} className="w-full">
          <TabsList className={cn("grid w-full grid-cols-2 h-12 mb-4", isRTL ? "flex-row-reverse" : "")}>
            <TabsTrigger value="login" className="text-sm font-semibold">
              <LogIn className={cn("h-4 w-4", isRTL ? "ml-2" : "mr-2")} />
              {language === 'fa' ? "ورود" : "Login"}
            </TabsTrigger>
            <TabsTrigger value="register" className="text-sm font-semibold">
              <UserPlus className={cn("h-4 w-4", isRTL ? "ml-2" : "mr-2")} />
              {language === 'fa' ? "ثبت‌نام" : "Register"}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <Card className="border-none shadow-2xl">
              <div className="h-1 bg-primary w-full" />
              <CardHeader className={isRTL ? "text-right" : ""}>
                <CardTitle className="text-2xl font-bold">{language === 'fa' ? "خوش آمدید" : "Welcome Back"}</CardTitle>
                <CardDescription>{language === 'fa' ? "وارد فضای کاری خود شوید" : "Access your workspace"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-xs">{error}</AlertDescription>
                  </Alert>
                )}
                
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email" className={isRTL ? "w-full text-right block" : ""}>{language === 'fa' ? "ایمیل" : "Email"}</Label>
                    <div className="relative">
                      <Mail className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                      <Input 
                        id="email" 
                        type="email" 
                        required 
                        className={isRTL ? "pr-10 text-right" : "pl-10"}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password" className={isRTL ? "w-full text-right block" : ""}>{language === 'fa' ? "رمز عبور" : "Password"}</Label>
                    <div className="relative">
                      <Lock className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                      <Input 
                        id="password" 
                        type="password" 
                        required 
                        className={isRTL ? "pr-10 text-right" : "pl-10"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-role" className={isRTL ? "w-full text-right block" : ""}>{t.clinicalRole}</Label>
                    <div className="relative">
                      <Shield className={cn("absolute top-3 h-4 w-4 text-muted-foreground z-10", isRTL ? "right-3" : "left-3")} />
                      <Select 
                        value={loginRole} 
                        onValueChange={(value) => setLoginRole(value as UserRole)}
                      >
                        <SelectTrigger className={isRTL ? "pr-10 text-right" : "pl-10"}>
                          <SelectValue placeholder={t.selectRole} />
                        </SelectTrigger>
                        <SelectContent>
                          {loginRoles.map((role) => (
                            <SelectItem key={role} value={role}>
                              {t[role as keyof typeof t] || ROLE_LABELS[role]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button type="submit" className="w-full bg-primary py-6 text-lg font-semibold" disabled={loading}>
                    {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : (language === 'fa' ? "ورود" : "Login")}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="register">
            <Card className="border-none shadow-2xl">
              <div className="h-1 bg-primary w-full" />
              <CardHeader className={isRTL ? "text-right" : ""}>
                <CardTitle className="text-2xl font-bold">{language === 'fa' ? "ایجاد حساب" : "Create Account"}</CardTitle>
                <CardDescription>{language === 'fa' ? "ثبت‌نام کاربر جدید" : "Register as a new user"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-xs">{error}</AlertDescription>
                  </Alert>
                )}
                
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="reg-name" className={isRTL ? "w-full text-right block" : ""}>{t.fullName}</Label>
                    <div className="relative">
                      <UserCircle className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                      <Input 
                        id="reg-name" 
                        required 
                        className={isRTL ? "pr-10 text-right" : "pl-10"}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-email" className={isRTL ? "w-full text-right block" : ""}>{language === 'fa' ? "ایمیل" : "Email"}</Label>
                    <div className="relative">
                      <Mail className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                      <Input 
                        id="reg-email" 
                        type="email" 
                        required 
                        className={isRTL ? "pr-10 text-right" : "pl-10"}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-role" className={isRTL ? "w-full text-right block" : ""}>{t.clinicalRole}</Label>
                    <div className="relative">
                      <Shield className={cn("absolute top-3 h-4 w-4 text-muted-foreground z-10", isRTL ? "right-3" : "left-3")} />
                      <Select 
                        value={registerRole} 
                        onValueChange={(value) => setRegisterRole(value as UserRole)}
                      >
                        <SelectTrigger className={isRTL ? "pr-10 text-right" : "pl-10"}>
                          <SelectValue placeholder={t.selectRole} />
                        </SelectTrigger>
                        <SelectContent>
                          {registrationRoles.map((role) => (
                            <SelectItem key={role} value={role}>
                              {t[role as keyof typeof t] || ROLE_LABELS[role]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-password" className={isRTL ? "w-full text-right block" : ""}>{language === 'fa' ? "رمز عبور" : "Password"}</Label>
                    <div className="relative">
                      <Lock className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                      <Input 
                        id="reg-password" 
                        type="password" 
                        required 
                        className={isRTL ? "pr-10 text-right" : "pl-10"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                  </div>

                  <Button type="submit" className="w-full bg-primary py-6 text-lg font-semibold" disabled={loading}>
                    {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : (language === 'fa' ? "ثبت‌نام" : "Complete Registration")}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
