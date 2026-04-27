
"use client"

import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Mail, 
  Lock, 
  Loader2, 
  UserCircle, 
  AlertCircle, 
  UserPlus, 
  LogIn, 
  Shield, 
  Phone, 
  Calendar as CalendarIcon, 
  Users,
  Eye,
  EyeOff
} from 'lucide-react';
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore, useUser } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { UserRole } from '@/lib/constants';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';

export default function AuthPage() {
  const { t, language } = useLanguage();
  const { user: authUser, isUserLoading } = useUser();
  const [loading, setLoading] = useState(false);
  
  // Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // Registration State
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('+93');
  const [gender, setGender] = useState('female');
  const [dobDate, setDobDate] = useState<Date | undefined>(undefined);
  
  // Visibility State
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  
  // Default to 'patient' role for self-registration
  const registerRole: UserRole = 'patient';
  
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('login');
  
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();

  const isRTL = language === 'fa';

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
    if (!loginEmail || !loginPassword) {
      setError(t.fillAllFields);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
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

      router.push('/dashboard');
    } catch (err: any) {
      setError(t.invalidCredentials);
      setLoading(false);
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    
    // Ensure it always starts with +93
    if (!val.startsWith('+93')) {
      setPhoneNumber('+93');
      return;
    }

    // Only allow digits after prefix
    const suffix = val.slice(3).replace(/\D/g, '');
    
    // Enforce 9 characters limit after prefix (total 12)
    if (suffix.length <= 9) {
      setPhoneNumber('+93' + suffix);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!regEmail || !regPassword || !regConfirmPassword || !fullName || !dobDate) {
      setError(t.fillAllFields);
      return;
    }

    // Phone length validation (exactly 9 digits after +93 = 12 total)
    if (phoneNumber.length !== 12) {
      setError(t.invalidPhoneLength);
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setError(t.passwordsDoNotMatch);
      return;
    }

    if (regPassword.length < 6) {
      setError(t.weakPassword);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, regEmail, regPassword);
      const user = userCredential.user;
      
      const userRef = doc(firestore, 'users', user.uid);
      
      // Store in yyyy-MM-dd format as requested for clinical records
      const dobStored = format(dobDate, 'yyyy-MM-dd');

      const userData = {
        id: user.uid,
        email: user.email,
        fullName: fullName,
        role: registerRole,
        phoneNumber: phoneNumber,
        gender: gender,
        dateOfBirth: dobStored,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      // Create primary user profile
      await setDoc(userRef, userData, { merge: true });

      // Create patient record
      const roleRef = doc(firestore, 'patients', user.uid);
      await setDoc(roleRef, {
        id: user.uid,
        fullName: fullName,
        phoneNumber: phoneNumber,
        gender: gender,
        dateOfBirth: dobStored,
        admissionStatus: "OPD",
        address: "Not Provided",
        emergencyContactName: "Not Provided",
        emergencyContactPhone: "Not Provided",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }, { merge: true });

      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || "Registration failed.");
      setLoading(false);
    }
  };

  const currentYear = new Date().getFullYear();

  return (
    <div className={cn("flex min-h-screen items-center justify-center bg-background p-4", isRTL ? "font-farsi" : "")}>
      <div className="w-full max-w-lg space-y-8">
        <div className="flex flex-col items-center justify-center space-y-2 text-center">
          <div className="rounded-2xl bg-primary p-3 shadow-lg">
            <Activity className="h-10 w-10 text-primary-foreground" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-primary font-headline">SahetMand</h1>
          <p className="text-muted-foreground">{language === 'fa' ? "پلتفرم مدیریت سلامت" : "Integrated Health Platform"}</p>
        </div>

        <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setError(null); }} className="w-full">
          <TabsList className={cn("grid w-full grid-cols-2 h-12 mb-6", isRTL ? "flex-row-reverse" : "")}>
            <TabsTrigger value="login" className="text-sm font-semibold">
              <LogIn className={cn("h-4 w-4", isRTL ? "ml-2" : "mr-2")} />
              {language === 'fa' ? "ورود" : "Login"}
            </TabsTrigger>
            <TabsTrigger value="register" className="text-sm font-semibold">
              <UserPlus className={cn("h-4 w-4", isRTL ? "ml-2" : "mr-2")} />
              {language === 'fa' ? "ثبت‌نام بیمار" : "Register as Patient"}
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
                    <Label htmlFor="login-email" className={isRTL ? "w-full text-right block" : ""}>{language === 'fa' ? "ایمیل" : "Email"}</Label>
                    <div className="relative">
                      <Mail className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                      <Input 
                        id="login-email" 
                        type="email" 
                        required 
                        className={isRTL ? "pr-10 text-right" : "pl-10"}
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-password" className={isRTL ? "w-full text-right block" : ""}>{language === 'fa' ? "رمز عبور" : "Password"}</Label>
                    <div className="relative">
                      <Lock className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                      <Input 
                        id="login-password" 
                        type="password" 
                        required 
                        className={isRTL ? "pr-10 text-right" : "pl-10"}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                      />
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
                <CardTitle className="text-2xl font-bold">{language === 'fa' ? "ثبت‌نام بیمار" : "Register as Patient"}</CardTitle>
                <CardDescription>{language === 'fa' ? "ایجاد حساب کاربری بیمار جدید" : "Create a new patient account"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-xs">{error}</AlertDescription>
                  </Alert>
                )}
                
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      <Label htmlFor="reg-phone" className={isRTL ? "w-full text-right block" : ""}>{t.phoneNumber}</Label>
                      <div className="relative">
                        <Phone className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                        <Input 
                          id="reg-phone" 
                          type="tel"
                          required 
                          placeholder="7XXXXXXXX"
                          maxLength={12}
                          className={isRTL ? "pr-10 text-right" : "pl-10"}
                          value={phoneNumber}
                          onChange={handlePhoneChange}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="reg-gender" className={isRTL ? "w-full text-right block" : ""}>{t.gender}</Label>
                      <div className="relative">
                        <Users className={cn("absolute top-3 h-4 w-4 text-muted-foreground z-10", isRTL ? "right-3" : "left-3")} />
                        <Select value={gender} onValueChange={setGender}>
                          <SelectTrigger className={isRTL ? "pr-10 text-right" : "pl-10"}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="male">{t.male}</SelectItem>
                            <SelectItem value="female">{t.female}</SelectItem>
                            <SelectItem value="other">{t.other}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="reg-dob" className={isRTL ? "w-full text-right block" : ""}>{t.dob}</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            id="reg-dob"
                            variant={"outline"}
                            className={cn(
                              "w-full justify-start text-left font-normal h-10 border-input bg-background relative",
                              !dobDate && "text-muted-foreground",
                              isRTL ? "flex-row-reverse pr-10" : "pl-10"
                            )}
                          >
                            <CalendarIcon className={cn("absolute h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                            {dobDate ? format(dobDate, "dd/MM/yyyy") : (language === 'fa' ? "روز/ماه/سال" : "dd/mm/yyyy")}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={dobDate}
                            onSelect={setDobDate}
                            initialFocus
                            captionLayout="dropdown-buttons"
                            startMonth={new Date(currentYear - 120, 0)}
                            endMonth={new Date()}
                            disabled={{ after: new Date() }}
                          />
                        </PopoverContent>
                      </Popover>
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
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label htmlFor="reg-password" className={isRTL ? "w-full text-right block" : ""}>{language === 'fa' ? "رمز عبور" : "Password"}</Label>
                      <div className="relative">
                        <Lock className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                        <Input 
                          id="reg-password" 
                          type={showRegPassword ? "text" : "password"} 
                          required 
                          className={isRTL ? "pr-10 text-right" : "pl-10"}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword(!showRegPassword)}
                          className={cn("absolute top-3 text-muted-foreground hover:text-foreground", isRTL ? "left-3" : "right-3")}
                        >
                          {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <p className={cn("text-[10px] text-muted-foreground px-1", isRTL ? "text-right" : "")}>
                        {language === 'fa' ? "حداقل ۶ کاراکتر" : "Minimum 6 characters"}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="reg-confirm-password" className={isRTL ? "w-full text-right block" : ""}>{t.confirmPassword}</Label>
                      <div className="relative">
                        <Lock className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                        <Input 
                          id="reg-confirm-password" 
                          type={showRegConfirmPassword ? "text" : "password"} 
                          required 
                          className={isRTL ? "pr-10 text-right" : "pl-10"}
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                          className={cn("absolute top-3 text-muted-foreground hover:text-foreground", isRTL ? "left-3" : "right-3")}
                        >
                          {showRegConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <p className="h-4" />
                    </div>
                  </div>

                  <Button type="submit" className="w-full bg-primary py-6 text-lg font-semibold" disabled={loading}>
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        {t.creating}
                      </>
                    ) : (language === 'fa' ? "ایجاد حساب کاربری" : "Create Account")}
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
