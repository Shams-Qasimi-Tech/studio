
"use client"

import React, { useState } from 'react';
import Link from 'next/link';
import { Activity, ShieldCheck, Mail, Lock, Loader2, UserCircle, Stethoscope, Users, AlertCircle, Shield } from 'lucide-react';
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
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, serverTimestamp, writeBatch, getDoc } from 'firebase/firestore';
import { UserRole, ROLE_LABELS } from '@/lib/constants';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('admin');
  const [error, setError] = useState<string | null>(null);
  
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }

    // Firebase requires passwords to be at least 6 characters
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let userCredential;
      try {
        // Attempt to sign in with credentials
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      } catch (err: any) {
        // For the demo environment, if the user doesn't exist, we'll create them
        if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential' || err.code === 'auth/invalid-login-credentials') {
          try {
            userCredential = await createUserWithEmailAndPassword(auth, email, password);
          } catch (signUpErr: any) {
            throw new Error(signUpErr.message || "Authentication failed.");
          }
        } else {
          throw err;
        }
      }

      const user = userCredential.user;
      
      // Check if user profile already exists in Firestore
      const userRef = doc(firestore, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        /**
         * INITIAL BOOTSTRAP:
         * Use the user-selected role for the first-time profile creation.
         */
        const role = selectedRole;
        
        const roleCollection = role === 'doctor' ? 'doctors' : `roles_${role.replace('-', '_')}`;
        const roleRef = doc(firestore, roleCollection, user.uid);
        
        const roleData = role === 'doctor' ? {
          id: user.uid,
          userId: user.uid,
          fullName: email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1),
          specialization: "General Practice",
          contactNumber: "555-0100",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        } : {
          id: user.uid,
          role: role,
          fullName: email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        const userData = {
          id: user.uid,
          email: user.email,
          fullName: roleData.fullName,
          role: role,
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        const batch = writeBatch(firestore);
        batch.set(userRef, userData, { merge: true });
        batch.set(roleRef, roleData, { merge: true });
        await batch.commit();
      }

      router.push('/dashboard');
    } catch (err: any) {
      console.error("Login Error:", err);
      setError(err.message || "Failed to authenticate. Please check your credentials.");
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
            <CardDescription>Securely access your clinical workspace</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {error && (
              <Alert variant="destructive" className="py-2">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-xs">{error}</AlertDescription>
              </Alert>
            )}
            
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
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Assign Role (New Users)</Label>
                <div className="relative">
                  <Shield className="absolute left-3 top-3 h-4 w-4 text-muted-foreground z-10" />
                  <Select 
                    value={selectedRole} 
                    onValueChange={(value) => setSelectedRole(value as UserRole)}
                  >
                    <SelectTrigger className="pl-10">
                      <SelectValue placeholder="Select your clinical role" />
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
                <p className="text-[10px] text-muted-foreground italic">
                  Note: Role selection is only applied during your first registration.
                </p>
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
                    placeholder="Minimum 6 characters"
                    className="pl-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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

            <div className="pt-2">
              <p className="text-[10px] text-center text-muted-foreground bg-muted/50 p-2 rounded">
                Note: New users will be automatically registered on their first login.
              </p>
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
