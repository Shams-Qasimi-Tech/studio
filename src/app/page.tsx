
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
  
  // DOB Select States
  const [dobDay, setDobDay] = useState('');
  const [dobMonth, setDobMonth] = useState('');
  const [dobYear, setDobYear] = useState('');
  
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
    if (!regEmail || !regPassword || !regConfirmPassword || !fullName || !dobDay || !dobMonth || !dobYear) {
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

    // Construct Date and check for future
    const selectedDate = new Date(parseInt(dobYear), parseInt(dobMonth) - 1, parseInt(dobDay));
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate > today) {
      setError(language === 'fa' ? "تاریخ تولد نمی‌تواند در آینده باشد." : "Date of birth cannot be in the future.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, regEmail, regPassword);
      const user = userCredential.user;
      
      const userRef = doc(firestore, 'users', user.uid);
      
      // Store in yyyy-mm-dd format as requested
      const dobStored = `${dobYear}-${dobMonth.padStart(2, '0')}-${dobDay.padStart(2, '0')}`;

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
  const years = Array.from({ length: currentYear - 1950 + 1 }, (_, i) => (currentYear - i).toString());
  const months = [
    { value: '1', label: language === 'fa' ? 'ژانویه (1)' : 'January (1)' },
    { value: '2', label: language === 'fa' ? 'فوریه (2)' : 'February (2)' },
    { value: '3', label: language === 'fa' ? 'مارس (3)' : 'March (3)' },
    { value: '4', label: language === 'fa' ? 'آوریل (4)' : 'April (4)' },
    { value: '5', label: language === 'fa' ? 'مه (5)' : 'May (5)' },
    { value: '6', label: language === 'fa' ? 'ژوئن (6)' : 'June (6)' },
    { value: '7', label: language === 'fa' ? 'ژوئیه (7)' : 'July (7)' },
    { value: '8', label: language === 'fa' ? 'اوت (8)' : 'August (8)' },
    { value: '9', label: language === 'fa' ? 'سپتامبر (9)' : 'September (9)' },
    { value: '10', label: language === 'fa' ? 'اکتبر (10)' : 'October (10)' },
    { value: '11', label: language === 'fa' ? 'نوامبر (11)' : 'November (11)' },
    { value: '12', label: language === 'fa' ? 'دسامبر (12)' : 'December (12)' },
  ];
  const days = Array.from({ length: 31 }, (_, i) => (i + 1).toString());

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

                  <div className="space-y-4">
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
                      <Label className={isRTL ? "w-full text-right block" : ""}>{t.dob}</Label>
                      <div className={cn("grid grid-cols-3 gap-2", isRTL ? "flex-row-reverse" : "")}>
                        <Select value={dobDay} onValueChange={setDobDay}>
                          <SelectTrigger className={isRTL ? "text-right" : ""}>
                            <SelectValue placeholder={language === 'fa' ? "روز" : "Day"} />
                          </SelectTrigger>
                          <SelectContent>
                            {days.map(d => (
                              <SelectItem key={d} value={d}>{d}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        <Select value={dobMonth} onValueChange={setDobMonth}>
                          <SelectTrigger className={isRTL ? "text-right" : ""}>
                            <SelectValue placeholder={language === 'fa' ? "ماه" : "Month"} />
                          </SelectTrigger>
                          <SelectContent>
                            {months.map(m => (
                              <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        <Select value={dobYear} onValueChange={setDobYear}>
                          <SelectTrigger className={isRTL ? "text-right" : ""}>
                            <SelectValue placeholder={language === 'fa' ? "سال" : "Year"} />
                          </SelectTrigger>
                          <SelectContent>
                            {years.map(y => (
                              <SelectItem key={y} value={y}>{y}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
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

