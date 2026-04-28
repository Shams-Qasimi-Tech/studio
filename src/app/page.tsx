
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
  Phone, 
  Users,
  Eye,
  EyeOff,
  Stethoscope,
  Briefcase,
  Award,
  FileBadge,
  CheckCircle2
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore, useUser } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { UserRole, DOCTOR_SPECIALIZATIONS } from '@/lib/constants';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

export default function AuthPage() {
  const { t, language } = useLanguage();
  const { user: authUser, isUserLoading } = useUser();
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { toast } = useToast();
  
  useEffect(() => setMounted(true), []);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('+93');
  const [gender, setGender] = useState('female');
  const [regType, setRegType] = useState<'patient' | 'doctor'>('patient');
  
  const [dobDay, setDobDay] = useState('');
  const [dobMonth, setDobMonth] = useState('');
  const [dobYear, setDobYear] = useState('');

  // Doctor extra fields
  const [specialty, setSpecialty] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [experience, setExperience] = useState('');
  const [qualification, setQualification] = useState('');
  
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('login');
  
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();

  const isRTL = language === 'fa';

  useEffect(() => {
    // Only handle auto-redirect if we aren't showing a success message from registration
    if (authUser && mounted && !success) {
      const checkProfileAndRedirect = async () => {
        try {
          const userRef = doc(firestore, 'users', authUser.uid);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const data = userSnap.data();
            if (data.role === 'doctor' && data.isApproved === false) {
              setError(t.doctorPendingApproval);
              await signOut(auth);
              return;
            }
            router.push('/dashboard');
          }
        } catch (e) {
          // silent error
        }
      };
      checkProfileAndRedirect();
    }
  }, [authUser, firestore, router, mounted, t.doctorPendingApproval, auth, success]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) {
      setError(t.fillAllFields);
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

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
        return;
      }

      const data = userSnap.data();
      if (data.role === 'doctor' && data.isApproved === false) {
        await signOut(auth);
        setError(t.doctorPendingApproval);
        return;
      }

      router.push('/dashboard');
    } catch (err: any) {
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-email') {
        setError(t.invalidCredentials);
      } else {
        setError(err.message || "Login failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!val.startsWith('+93')) {
      setPhoneNumber('+93');
      return;
    }
    const suffix = val.slice(3).replace(/\D/g, '');
    if (suffix.length <= 9) {
      setPhoneNumber('+93' + suffix);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const requiredFields = [regEmail, regPassword, regConfirmPassword, fullName, dobDay, dobMonth, dobYear];
    if (regType === 'doctor') {
      requiredFields.push(specialty, licenseNumber, experience, qualification);
    }

    if (requiredFields.some(f => !f)) {
      setError(t.fillAllFields);
      return;
    }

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

    const selectedDate = new Date(parseInt(dobYear), parseInt(dobMonth) - 1, parseInt(dobDay));
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate > today) {
      setError(language === 'fa' ? "تاریخ تولد نمی‌تواند در آینده باشد." : "Date of birth cannot be in the future.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // 1. Auth Creation
      const userCredential = await createUserWithEmailAndPassword(auth, regEmail, regPassword);
      const user = userCredential.user;
      
      const dobStored = `${dobYear}-${dobMonth.padStart(2, '0')}-${dobDay.padStart(2, '0')}`;

      // 2. Profile data construction
      const userData: any = {
        id: user.uid,
        email: user.email,
        fullName: fullName,
        role: regType,
        phoneNumber: phoneNumber,
        gender: gender,
        dateOfBirth: dobStored,
        isActive: regType === 'patient',
        isApproved: regType === 'patient',
        status: regType === 'patient' ? 'active' : 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (regType === 'doctor') {
        userData.specialization = specialty;
        userData.licenseNumber = licenseNumber;
        userData.experienceYears = parseInt(experience);
        userData.qualification = qualification;
      }

      // 3. Write to Firestore
      const userRef = doc(firestore, 'users', user.uid);
      await setDoc(userRef, userData, { merge: true });

      // 4. Role-specific additional records
      if (regType === 'patient') {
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
      } else {
        // DOCTOR SUCCESS PATH
        setSuccess(language === 'fa' 
          ? "درخواست شما ثبت شد و در انتظار تأیید مدیریت است." 
          : "Your doctor account has been submitted and is pending admin approval.");
        
        // Clear form inputs
        setRegEmail('');
        setRegPassword('');
        setRegConfirmPassword('');
        setFullName('');
        setPhoneNumber('+93');
        setSpecialty('');
        setLicenseNumber('');
        setExperience('');
        setQualification('');
        setDobDay('');
        setDobMonth('');
        setDobYear('');

        // Sign out immediately so they have to wait for approval
        await signOut(auth);

        // Switch to login tab after 2 seconds
        setTimeout(() => {
          setActiveTab('login');
          setSuccess(null);
        }, 2000);
      }
    } catch (err: any) {
      console.error("Registration Error:", err);
      if (err.code === 'auth/email-already-in-use') {
        setError(t.emailAlreadyInUse);
      } else if (err.code === 'auth/invalid-email') {
        setError(language === 'fa' ? "ایمیل نامعتبر است." : "Invalid email address.");
      } else if (err.code === 'auth/weak-password') {
        setError(t.weakPassword);
      } else {
        setError(err.message || "Registration failed.");
      }
    } finally {
      // THIS ENSURES BUTTON STOPS SHOWING "CREATING..."
      setLoading(false);
    }
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: currentYear - 1920 + 1 }, (_, i) => (currentYear - i).toString());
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

  if (!mounted || isUserLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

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

        <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setError(null); setSuccess(null); }} className="w-full">
          <TabsList className={cn("grid w-full grid-cols-2 h-12 mb-6", isRTL ? "flex-row-reverse" : "")}>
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
                  <Alert variant={error === t.doctorPendingApproval ? "default" : "destructive"}>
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
                <CardTitle className="text-2xl font-bold">{t.createMedicalRecord}</CardTitle>
                <div className="mt-4">
                  <RadioGroup value={regType} onValueChange={(v: any) => setRegType(v)} className={cn("flex gap-4", isRTL ? "flex-row-reverse" : "")}>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="patient" id="r1" />
                      <Label htmlFor="r1">{t.patient}</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="doctor" id="r2" />
                      <Label htmlFor="r2">{t.doctor}</Label>
                    </div>
                  </RadioGroup>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-xs">{error}</AlertDescription>
                  </Alert>
                )}

                {success && (
                  <Alert className="bg-emerald-50 border-emerald-200 text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <AlertDescription className="text-xs">{success}</AlertDescription>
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

                  {regType === 'doctor' && (
                    <div className="space-y-4 pt-2 border-t">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="specialty" className={isRTL ? "w-full text-right block" : ""}>{t.specialty}</Label>
                          <div className="relative">
                            <Stethoscope className={cn("absolute top-3 h-4 w-4 text-muted-foreground z-10", isRTL ? "right-3" : "left-3")} />
                            <Select value={specialty} onValueChange={setSpecialty}>
                              <SelectTrigger className={isRTL ? "pr-10 text-right" : "pl-10"}>
                                <SelectValue placeholder={t.selectSpecialty} />
                              </SelectTrigger>
                              <SelectContent>
                                {DOCTOR_SPECIALIZATIONS.map(spec => (
                                  <SelectItem key={spec} value={spec}>{spec}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="license" className={isRTL ? "w-full text-right block" : ""}>{t.licenseNumber}</Label>
                          <div className="relative">
                            <FileBadge className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                            <Input 
                              id="license" 
                              required 
                              className={isRTL ? "pr-10 text-right" : "pl-10"}
                              value={licenseNumber}
                              onChange={(e) => setLicenseNumber(e.target.value)}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="exp" className={isRTL ? "w-full text-right block" : ""}>{t.experienceYears}</Label>
                          <div className="relative">
                            <Briefcase className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                            <Input 
                              id="exp" 
                              type="number"
                              required 
                              className={isRTL ? "pr-10 text-right" : "pl-10"}
                              value={experience}
                              onChange={(e) => setExperience(e.target.value)}
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="qual" className={isRTL ? "w-full text-right block" : ""}>{t.qualification}</Label>
                          <div className="relative">
                            <Award className={cn("absolute top-3 h-4 w-4 text-muted-foreground", isRTL ? "right-3" : "left-3")} />
                            <Input 
                              id="qual" 
                              required 
                              placeholder="MD, PhD, MBBS"
                              className={isRTL ? "pr-10 text-right" : "pl-10"}
                              value={qualification}
                              onChange={(e) => setQualification(e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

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
