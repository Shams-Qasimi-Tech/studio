
"use client"

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
  Activity
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { UserRole } from '@/lib/constants';
import { useLanguage } from '@/components/language-context';

interface NavItem {
  id: string;
  href: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  { id: 'dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'doctor', 'receptionist', 'nurse', 'pharmacist', 'lab-technician', 'accountant'] },
  { id: 'patients', href: '/patients', icon: Users, roles: ['admin', 'doctor', 'receptionist', 'nurse'] },
  { id: 'doctors', href: '/doctors', icon: Stethoscope, roles: ['admin', 'receptionist'] },
  { id: 'appointments', href: '/appointments', icon: Calendar, roles: ['admin', 'doctor', 'receptionist'] },
  { id: 'admissions', href: '/admissions', icon: Bed, roles: ['admin', 'nurse', 'receptionist', 'doctor'] },
  { id: 'pharmacy', href: '/pharmacy', icon: Pill, roles: ['admin', 'pharmacist', 'doctor'] },
  { id: 'laboratory', href: '/laboratory', icon: Microscope, roles: ['admin', 'lab-technician', 'doctor'] },
  { id: 'billing', href: '/billing', icon: Receipt, roles: ['admin', 'accountant'] },
  { id: 'reports', href: '/reports', icon: BarChart, roles: ['admin', 'accountant'] },
  { id: 'staffAdmin', href: '/staff', icon: ShieldCheck, roles: ['admin'] },
  { id: 'settings', href: '/settings', icon: Settings, roles: ['admin', 'doctor', 'receptionist', 'nurse', 'pharmacist', 'lab-technician', 'accountant'] },
];

export function SidebarNav({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const { t, language } = useLanguage();

  return (
    <nav className="flex flex-col gap-1 p-4">
      <div className={`mb-6 flex items-center gap-2 px-2 ${language === 'fa' ? 'flex-row-reverse' : ''}`}>
        <Activity className="h-8 w-8 text-primary" />
        <span className="text-xl font-bold tracking-tight text-primary font-headline">{t.appName}</span>
      </div>
      
      {navItems
        .filter(item => item.roles.includes(role))
        .map((item) => {
          const isActive = pathname.startsWith(item.href);
          const label = (t as any)[item.id] || item.id;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                isActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-muted-foreground",
                language === 'fa' && "flex-row-reverse text-right"
              )}
            >
              <item.icon className={cn("h-5 w-5", isActive ? "text-primary" : "text-muted-foreground group-hover:text-primary")} />
              <span>{label}</span>
            </Link>
          );
        })}
    </nav>
  );
}
