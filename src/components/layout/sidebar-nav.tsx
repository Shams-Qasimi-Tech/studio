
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
  ClipboardList, 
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

interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  { title: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'doctor', 'receptionist', 'nurse', 'pharmacist', 'lab-technician', 'accountant'] },
  { title: 'Patients', href: '/patients', icon: Users, roles: ['admin', 'doctor', 'receptionist', 'nurse'] },
  { title: 'Doctors', href: '/doctors', icon: Stethoscope, roles: ['admin', 'receptionist'] },
  { title: 'Appointments', href: '/appointments', icon: Calendar, roles: ['admin', 'doctor', 'receptionist'] },
  { title: 'Admissions', href: '/admissions', icon: Bed, roles: ['admin', 'nurse', 'receptionist', 'doctor'] },
  { title: 'Pharmacy', href: '/pharmacy', icon: Pill, roles: ['admin', 'pharmacist', 'doctor'] },
  { title: 'Laboratory', href: '/laboratory', icon: Microscope, roles: ['admin', 'lab-technician', 'doctor'] },
  { title: 'Billing', href: '/billing', icon: Receipt, roles: ['admin', 'accountant'] },
  { title: 'Reports', href: '/reports', icon: BarChart, roles: ['admin', 'accountant'] },
  { title: 'Staff Admin', href: '/staff', icon: ShieldCheck, roles: ['admin'] },
  { title: 'Settings', href: '/settings', icon: Settings, roles: ['admin', 'doctor', 'receptionist', 'nurse', 'pharmacist', 'lab-technician', 'accountant'] },
];

export function SidebarNav({ role }: { role: UserRole }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 p-4">
      <div className="mb-6 flex items-center gap-2 px-2">
        <Activity className="h-8 w-8 text-primary" />
        <span className="text-xl font-bold tracking-tight text-primary font-headline">HealthSphere</span>
      </div>
      
      {navItems
        .filter(item => item.roles.includes(role))
        .map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                isActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-muted-foreground"
              )}
            >
              <item.icon className={cn("h-5 w-5", isActive ? "text-primary" : "text-muted-foreground group-hover:text-primary")} />
              {item.title}
            </Link>
          );
        })}
    </nav>
  );
}
