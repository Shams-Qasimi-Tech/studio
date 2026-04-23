
"use client"

import React, { useState, useEffect } from 'react';
import { Activity, ShieldCheck, Mail, Lock, Loader2, UserCircle, AlertCircle, UserPlus, LogIn, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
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
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function AuthPage() {
  const { t, language } = useLanguage();
  const { user: authUser, isUserLoading } = useUser();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('nurse');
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
          // Silent failure for profile check in background
        }
      };
      checkProfileAndRedirect();
    }
  }, [authUser, firestore, router, loading, error]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !selectedRole) {
      setError(t.fillAllFields);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Verify if profile exists in Firestore
      const userRef = doc(firestore, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        await signOut(auth);
        setError(language === 'fa' 
          ? "حساب کاربری یافت شد اما پروفایل بالینی ثبت نشده است. لطفاً ثبت‌نام کنید." 
          : "Account found but no clinical profile registered. Please complete registration.");
        setLoading(false);
        return;
      }

      // If user selected a different role than registered, synchronize permissions
      if (userSnap.data().role !== selectedRole) {
        const roleCollection = selectedRole === 'doctor' ? 'doctors' : `roles_${selectedRole.replace('-', '_')}`;
        const roleRef = doc(firestore, roleCollection, user.uid);
        
        // Wait for role update to ensure security rules are ready before redirect
        const profileUpdate = setDoc(userRef, { role: selectedRole, updatedAt: serverTimestamp() }, { merge: true });
        const roleUpdate = setDoc(roleRef, { 
          id: user.uid, 
          userId: user.uid,
          fullName: userSnap.data().fullName || email.split('@')[0],
          role: selectedRole, 
          updatedAt: serverTimestamp() 
        }, { merge: true });

        Promise.all([profileUpdate, roleUpdate])
          .then(() => {
            router.push('/dashboard');
          })
          .catch(err => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
              path: userRef.path,
              operation: 'update',
              requestResourceData: { role: selectedRole }
            }));
            setLoading(false);
          });
      } else {
        router.push('/dashboard');
      }
    } catch (err: any) {
      let message = t.invalidCredentials || "Authentication failed.";
      if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        message = t.invalidCredentials;
      } else if (err.code === 'auth/wrong-password') {
        message = t.wrongPassword;
      } else {
        message = err.message || message;
      }
      setError(message);
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !fullName || !selectedRole) {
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
      // 1. Create Auth User
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // 2. Prepare Profile Data
      const roleCollection = selectedRole === 'doctor' ? 'doctors' : `roles_${selectedRole.replace('-', '_')}`;
      const roleRef = doc(firestore, roleCollection, user.uid);
      const userRef = doc(firestore, 'users', user.uid);
      
      const userData = {
        id: user.uid,
        email: user.email,
        fullName: fullName,
        role: selectedRole,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const roleData = selectedRole === 'doctor' ? {
        id: user.uid,
        userId: user.uid,
        fullName: fullName,
        specialization: "General Practice",
        contactNumber: "Not Provided",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      } : {
        ...userData
      };

      // 3. Save to Firestore and wait for acknowledgement to avoid rule race conditions
      const writeUser = setDoc(userRef, userData, { merge: true });
      const writeRole = setDoc(roleRef, roleData, { merge: true });

      Promise.all([writeUser, writeRole])
        .then(() => {
          setLoading(false);
          router.push('/dashboard');
        })
        .catch(err => {
          setLoading(false);
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: userRef.path,
            operation: 'create',
            requestResourceData: userData
          }));
        });
    } catch (err: any) {
      let message = err.message;
      if (err.code === 'auth/email-already-in-use') {
        message = t.emailAlreadyInUse;
      } else if (err.code === 'auth/invalid-email') {
        message = t.invalidCredentials;
      } else if (err.code === 'auth/weak-password') {
        message = t.weakPassword;
      }
      setError(message);
      setLoading(false);
    }
  };

  if (isUserLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-sm font-medium text-muted-foreground animate-pulse">Initializing Secure EHR Portal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex min-h-screen items-center justify-center bg-background p-4 sm:p-6 lg:p-8", isRTL ? "font-farsi" : "")}>
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center justify-center space-y-2 text-center">
          <div className="rounded-2xl bg-primary p-3 shadow-lg shadow-primary/20">
            <Activity className="h-10 w-10 text-primary-foreground" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-primary font-headline">SahetMand EHR</h1>
          <p className="text-muted-foreground">{language === 'fa' ? "پلتفرم مدیریت یکپارچه بیمارستانی" : "Integrated Hospital Management Platform"}</p>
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
            <Card className="border-none shadow-2xl overflow-hidden">
              <div className="h-1 bg-primary w-full" />
              <CardHeader className={isRTL ? "text-right" : ""}>
                <CardTitle className="text-2xl font-bold font-headline">{language === 'fa' ? "خوش آمدید" : "Welcome Back"}</CardTitle>
                <CardDescription>{language === 'fa' ? "وارد فضای کاری بالینی خود شوید" : "Access your clinical workspace"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <Alert variant="destructive" className="animate-in slide-in-from-top-2 duration-300">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-xs font-medium">{error}</AlertDescription>
                  </Alert>
                )}
                
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email" className={isRTL ? "w-full text-right block" : ""}>{language === 'fa' ? "ایمیل کاری" : "Work Email"}</Label>
                    <div className="relative">
                      <Mail className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                      <Input 
                        id="email" 
                        placeholder="name@hospital.com" 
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
                        placeholder="••••••"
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
                        value={selectedRole} 
                        onValueChange={(value) => setSelectedRole(value as UserRole)}
                      >
                        <SelectTrigger className={isRTL ? "pr-10 text-right" : "pl-10"}>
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
                    </div>
                  </div>

                  <Button type="submit" className="w-full bg-primary py-6 text-lg font-semibold shadow-lg shadow-primary/20 hover:scale-[1.02] transition-transform" disabled={loading}>
                    {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : (language === 'fa' ? "ورود به سیستم" : "Access Dashboard")}
                  </Button>
                </form>
              </CardContent>
              <CardFooter className="flex flex-col items-center gap-3 border-t bg-muted/30 p-4">
                <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-medium uppercase tracking-widest">
                  <ShieldCheck className="h-3 w-3 text-primary" />
                  {language === 'fa' ? "فقط برای کاربران ثبت‌نام شده" : "Authorized Personnel Only"}
                </div>
              </CardFooter>
            </Card>
          </TabsContent>

          <TabsContent value="register">
            <Card className="border-none shadow-2xl overflow-hidden">
              <div className="h-1 bg-primary w-full" />
              <CardHeader className={isRTL ? "text-right" : ""}>
                <CardTitle className="text-2xl font-bold font-headline">{language === 'fa' ? "ایجاد حساب" : "Create Account"}</CardTitle>
                <CardDescription>{language === 'fa' ? "ثبت‌نام برای کادر درمانی جدید" : "Register as a medical professional"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <Alert variant="destructive" className="animate-in slide-in-from-top-2 duration-300">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-xs font-medium">{error}</AlertDescription>
                  </Alert>
                )}
                
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="reg-name" className={isRTL ? "w-full text-right block" : ""}>{t.fullName}</Label>
                    <div className="relative">
                      <UserCircle className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                      <Input 
                        id="reg-name" 
                        placeholder={language === 'fa' ? "مثلاً: دکتر سارا احمدی" : "e.g. Dr. Sarah Mitchell"} 
                        required 
                        className={isRTL ? "pr-10 text-right" : "pl-10"}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-email" className={isRTL ? "w-full text-right block" : ""}>{language === 'fa' ? "ایمیل کاری" : "Work Email"}</Label>
                    <div className="relative">
                      <Mail className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                      <Input 
                        id="reg-email" 
                        placeholder="name@hospital.com" 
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
                        value={selectedRole} 
                        onValueChange={(value) => setSelectedRole(value as UserRole)}
                      >
                        <SelectTrigger className={isRTL ? "pr-10 text-right" : "pl-10"}>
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
                        placeholder={language === 'fa' ? "حداقل ۶ کاراکتر" : "Min. 6 characters"}
                        className={isRTL ? "pr-10 text-right" : "pl-10"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                  </div>

                  <Button type="submit" className="w-full bg-primary py-6 text-lg font-semibold shadow-lg shadow-primary/20 hover:scale-[1.02] transition-transform" disabled={loading}>
                    {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : (language === 'fa' ? "تکمیل ثبت‌نام" : "Create Profile")}
                  </Button>
                </form>
              </CardContent>
              <CardFooter className="flex justify-center border-t bg-muted/30 p-4">
                <p className="text-[10px] text-center text-muted-foreground italic font-medium">
                  {language === 'fa' ? "پس از ثبت‌نام، پروفایل حرفه‌ای شما بلافاصله فعال خواهد شد." : "Upon registration, your professional profile will be activated immediately."}
                </p>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="text-center text-sm text-muted-foreground font-medium">
          &copy; 2026 SahetMand Medical Solutions. {language === 'fa' ? "تمامی حقوق محفوظ است." : "All rights reserved."}
        </div>
      </div>
    </div>
  );
}
