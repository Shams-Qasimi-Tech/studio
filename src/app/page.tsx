
"use client"

import React, { useState } from 'react';
import Link from 'next/link';
import { Activity, ShieldCheck, Mail, Lock, Loader2, UserCircle, Stethoscope, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { signInAnonymously } from 'firebase/auth';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // For demo purposes, we'll just treat any email login as an admin
    handleQuickLogin('admin');
  };

  const handleQuickLogin = async (role: string) => {
    setLoading(true);
    try {
      // Perform real Firebase Authentication
      const userCredential = await signInAnonymously(auth);
      const user = userCredential.user;

      // Determine collections based on role
      const roleCollection = role === 'doctor' ? 'doctors' : `roles_${role.replace('-', '_')}`;
      const roleRef = doc(firestore, roleCollection, user.uid);
      const userRef = doc(firestore, 'users', user.uid);
      
      const roleData = role === 'doctor' ? {
        id: user.uid,
        userId: user.uid,
        fullName: `Dr. Demo ${role.charAt(0).toUpperCase() + role.slice(1).replace('-', ' ')}`,
        specialization: "General Practice",
        contactNumber: "555-0100",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      } : {
        id: user.uid,
        role: role,
        fullName: `Demo ${role.charAt(0).toUpperCase() + role.slice(1).replace('-', ' ')}`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const userData = {
        id: user.uid,
        email: `${role}@sahetmand.demo`,
        fullName: roleData.fullName,
        role: role,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      /**
       * CRITICAL BOOTSTRAP:
       * Use a writeBatch to ensure atomicity. We write both the user profile
       * and the role lookup record simultaneously so the security rules
       * always see a consistent state.
       */
      const batch = writeBatch(firestore);
      batch.set(userRef, userData, { merge: true });
      batch.set(roleRef, roleData, { merge: true });
      
      await batch.commit();

      // Increased delay to ensure global consistency before navigation
      await new Promise(resolve => setTimeout(resolve, 1500));

      router.push('/dashboard');
    } catch (error) {
      console.error("Critical Login Error:", error);
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center justify-center space-y-2 text-center">
          <div className="rounded-2xl bg-primary p-3 shadow-lg shadow-primary/20">
            <Activity className="h-10 w-10 text-primary-foreground" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-primary font-headline">SahetMand EHR</h1>
          <p className="text-muted-foreground">Integrated Hospital Management Platform</p>
        </div>

        <Card className="border-none shadow-2xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold font-headline">Sign In</CardTitle>
            <CardDescription>Enter any credentials or use a demo account below</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Work Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    id="email" 
                    placeholder="name@sahetmand.com" 
                    type="email" 
                    required 
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link 
                    href="#" 
                    className="text-xs text-primary hover:underline font-medium"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    id="password" 
                    type="password" 
                    required 
                    className="pl-10"
                  />
                </div>
              </div>
              <Button type="submit" className="w-full bg-primary py-6 text-lg font-semibold" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  "Access Dashboard"
                )}
              </Button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground font-semibold">Demo Quick Access</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <Button variant="outline" size="sm" className="flex flex-col h-auto py-2 gap-1" onClick={() => handleQuickLogin('admin')} disabled={loading}>
                <UserCircle className="h-4 w-4" />
                <span className="text-[10px]">Admin</span>
              </Button>
              <Button variant="outline" size="sm" className="flex flex-col h-auto py-2 gap-1" onClick={() => handleQuickLogin('doctor')} disabled={loading}>
                <Stethoscope className="h-4 w-4" />
                <span className="text-[10px]">Doctor</span>
              </Button>
              <Button variant="outline" size="sm" className="flex flex-col h-auto py-2 gap-1" onClick={() => handleQuickLogin('receptionist')} disabled={loading}>
                <Users className="h-4 w-4" />
                <span className="text-[10px]">Staff</span>
              </Button>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4 text-center">
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="h-3 w-3" />
              Secure Role-Based Access Control
            </div>
          </CardFooter>
        </Card>

        <div className="text-center text-sm text-muted-foreground">
          &copy; 2026 SahetMand Medical Solutions. All rights reserved.
        </div>
      </div>
    </div>
  );
}
