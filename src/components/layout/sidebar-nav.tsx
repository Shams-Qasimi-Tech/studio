"use client"

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  Users, 
  Stethoscope, 
  Calendar, 
  Bed, 
  Pill, 
  Microscope, 
  Receipt, 
  BarChart, 
  Settings,
  ShieldCheck,
  Activity,
  LogOut,
  FileText,
  Bell
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { UserRole } from '@/lib/constants';
import { useLanguage } from '@/components/language-context';
import { useFirebase } from '@/firebase';
import { signOut } from 'firebase/auth';

interface NavItem {
  id: string;
  href: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  { id: 'dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'doctor', 'receptionist', 'nurse', 'pharmacist', 'lab-technician', 'accountant', 'patient'] },
  { id: 'patients', href: '/patients', icon: Users, roles: ['admin', 'doctor', 'receptionist', 'nurse'] },
  { id: 'doctors', href: '/doctors', icon: Stethoscope, roles: ['admin', 'receptionist'] },
  { id: 'appointments', href: '/appointments', icon: Calendar, roles: ['admin', 'doctor', 'receptionist'] },
  { id: 'myAppointments', href: '/my-appointments', icon: Calendar, roles: ['patient'] },
  { id: 'admissions', href: '/admissions', icon: Bed, roles: ['admin', 'nurse', 'receptionist', 'doctor'] },
  { id: 'medicalHistory', href: '/my-medical-history', icon: FileText, roles: ['patient'] },
  { id: 'laboratory', href: '/laboratory', icon: Microscope, roles: ['admin', 'lab-technician', 'doctor'] },
  { id: 'myLabResults', href: '/my-lab-results', icon: Microscope, roles: ['patient'] },
  { id: 'billing', href: '/billing', icon: Receipt, roles: ['admin', 'accountant'] },
  { id: 'myBilling', href: '/billing', icon: Receipt, roles: ['patient'] },
  { id: 'staffAdmin', href: '/staff', icon: ShieldCheck, roles: ['admin'] },
  { id: 'settings', href: '/settings', icon: Settings, roles: ['admin', 'doctor', 'receptionist', 'nurse', 'pharmacist', 'lab-technician', 'accountant', 'patient'] },
];

export function SidebarNav({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const { auth } = useFirebase();
  const router = useRouter();
  const { t, language } = useLanguage();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/');
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const isRTL = language === 'fa';

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-20 items-center gap-3 px-8", isRTL ? "flex-row-reverse" : "")}>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Activity className="h-6 w-6" />
        </div>
        <span className="text-xl font-bold tracking-tight text-foreground font-headline">{t.appName}</span>
      </div>

      <nav className="flex-1 space-y-1 px-4 py-4">
        {navItems
          .filter(item => item.roles.includes(role))
          .map((item) => {
            const isActive = pathname === item.href;
            const label = (t as any)[item.id] || item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "group flex items-center gap-4 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200",
                  isActive 
                    ? "bg-primary text-white shadow-lg shadow-primary/20" 
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                  isRTL ? "flex-row-reverse text-right" : ""
                )}
              >
                <item.icon className={cn("h-5 w-5", isActive ? "text-white" : "text-muted-foreground group-hover:text-primary")} />
                <span>{label}</span>
              </Link>
            );
          })}
      </nav>

      <div className="p-4 border-t">
        <button
          onClick={handleLogout}
          className={cn(
            "flex w-full items-center gap-4 rounded-xl px-4 py-3 text-sm font-semibold text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive",
            isRTL ? "flex-row-reverse text-right" : ""
          )}
        >
          <LogOut className="h-5 w-5" />
          <span>{t.logout}</span>
        </button>
      </div>
    </div>
  );
}