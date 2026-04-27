
"use client"

import React, { useState, useMemo, useEffect } from 'react';
import { SidebarNav } from './sidebar-nav';
import { UserRole, ROLE_LABELS } from '@/lib/constants';
import { 
  Bell, 
  Search, 
  Menu, 
  LogOut,
  User as UserIcon,
  ChevronRight,
  UserCircle,
  ChevronDown,
  Moon,
  Sun,
  Settings as SettingsIcon,
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useFirebase, useCollection, useDoc, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { collection, query, orderBy, limit, doc, serverTimestamp } from 'firebase/firestore';
import Link from 'next/link';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useLanguage } from '@/components/language-context';
import { useTheme } from '@/components/theme-context';
import { cn } from '@/lib/utils';

interface DashboardShellProps {
  children: React.ReactNode;
  user: {
    name: string;
    role: UserRole;
    avatar?: string;
  };
}

const STAFF_ROLES = ['admin', 'doctor', 'receptionist', 'nurse', 'pharmacist', 'lab-technician', 'accountant'];

export function DashboardShell({ children, user: displayUser }: DashboardShellProps) {
  const { firestore, auth, user } = useFirebase();
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [globalSearch, setGlobalSearch] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const currentRole = displayUser.role;
  const userId = user?.uid;
  
  const isStaffRole = useMemo(() => STAFF_ROLES.includes(currentRole), [currentRole]);

  const roleCollection = useMemo(() => {
    if (!isStaffRole) return null;
    if (currentRole === 'doctor') return 'doctors';
    return `roles_${currentRole.replace('-', '_')}`;
  }, [currentRole, isStaffRole]);

  // --- Self-Healing Role Sync ---
  // Ensures staff members have their optimized role lookup document
  useEffect(() => {
    if (firestore && userId && isStaffRole && roleCollection) {
      const roleRef = doc(firestore, roleCollection, userId);
      setDocumentNonBlocking(roleRef, { 
        id: userId, 
        role: currentRole, 
        fullName: displayUser.name,
        updatedAt: serverTimestamp() 
      }, { merge: true });
    }
  }, [firestore, userId, currentRole, displayUser.name, roleCollection, isStaffRole]);

  // Authorization Guard: Check if lookup doc exists before querying staff data
  const lookupRef = useMemoFirebase(() => {
    if (!firestore || !userId || !isStaffRole || !roleCollection) return null;
    return doc(firestore, roleCollection, userId);
  }, [firestore, userId, isStaffRole, roleCollection]);
  
  const { data: lookupDoc } = useDoc(lookupRef);
  const isAuthorized = !isStaffRole || !!lookupDoc;

  const notificationsRef = useMemoFirebase(() => {
    if (!firestore || !userId) return null;
    return collection(firestore, 'users', userId, 'notifications');
  }, [firestore, userId]);

  const notificationsQuery = useMemoFirebase(() => {
    if (!notificationsRef) return null;
    return query(notificationsRef, orderBy('createdAt', 'desc'), limit(10));
  }, [notificationsRef]);

  const { data: notifications } = useCollection(notificationsQuery);
  const unreadCount = useMemo(() => notifications?.filter(n => !n.isRead).length || 0, [notifications]);

  const patientsRef = useMemoFirebase(() => {
    if (!firestore || !userId || !isStaffRole || !isAuthorized) return null;
    const patientAccessRoles = ['admin', 'doctor', 'receptionist', 'nurse'];
    if (!patientAccessRoles.includes(currentRole)) return null;
    return collection(firestore, 'patients');
  }, [firestore, userId, currentRole, isAuthorized, isStaffRole]);

  const { data: allPatients } = useCollection(patientsRef);

  const searchResults = useMemo(() => {
    if (globalSearch.length < 2) return [];
    return allPatients?.filter(p => p.fullName?.toLowerCase().includes(globalSearch.toLowerCase())).slice(0, 5) || [];
  }, [globalSearch, allPatients]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/');
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'fa' : 'en');
  };

  const isRTL = language === 'fa';

  return (
    <div className={cn("flex min-h-screen bg-background text-foreground", isRTL ? "font-farsi text-right" : "")}>
      <aside className={cn("hidden w-64 border-r bg-card lg:block", isRTL ? "border-l border-r-0" : "")}>
        <SidebarNav role={currentRole} />
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 md:h-20 items-center justify-between bg-card px-4 md:px-8 border-b">
          <div className="flex items-center gap-2 md:gap-4 flex-1">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side={isRTL ? 'right' : 'left'} className="w-64 p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>{isRTL ? 'منوی ناوبری' : 'Navigation Menu'}</SheetTitle>
                </SheetHeader>
                <SidebarNav role={currentRole} />
              </SheetContent>
            </Sheet>
            
            <div className="relative w-full max-w-[200px] md:max-w-md hidden sm:block">
              <Popover open={isSearchOpen && globalSearch.length >= 2} onOpenChange={setIsSearchOpen}>
                <PopoverTrigger asChild>
                  <div className="relative w-full">
                    <Search className={cn("absolute top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground", isRTL ? "right-4" : "left-4")} />
                    <Input
                      type="search"
                      placeholder={t.searchPatients}
                      className={cn("h-10 md:h-12 bg-muted border-none rounded-full text-sm", isRTL ? "pr-10 md:pr-12 text-right" : "pl-10 md:pl-12")}
                      value={globalSearch}
                      onChange={(e) => {
                        setGlobalSearch(e.target.value);
                        setIsSearchOpen(true);
                      }}
                      onFocus={() => setIsSearchOpen(true)}
                    />
                  </div>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-2" align={isRTL ? 'end' : 'start'} onOpenAutoFocus={(e) => e.preventDefault()}>
                  <div className="space-y-1">
                    <h5 className={cn("text-[10px] uppercase font-bold text-muted-foreground px-2 py-1 tracking-wider", isRTL ? "text-right" : "")}>{isRTL ? 'نتایج بیمار' : 'Patient Results'}</h5>
                    {searchResults && searchResults.length > 0 ? (
                      searchResults.map((p) => (
                        <Link 
                          key={p.id} 
                          href="/patients" 
                          className={cn("flex items-center justify-between p-2 rounded-md hover:bg-muted transition-colors", isRTL ? "flex-row-reverse" : "")}
                          onClick={() => {
                            setGlobalSearch('');
                            setIsSearchOpen(false);
                          }}
                        >
                          <div className={cn("flex items-center gap-3", isRTL ? "flex-row-reverse" : "")}>
                            <UserCircle className="h-4 w-4 text-primary" />
                            <div className={cn("flex flex-col", isRTL ? "text-right" : "text-start")}>
                              <span className="text-sm font-medium">{p.fullName}</span>
                              <span className="text-[10px] text-muted-foreground">{p.phoneNumber}</span>
                            </div>
                          </div>
                          <ChevronRight className={cn("h-3 w-3 text-muted-foreground", isRTL ? "rotate-180" : "")} />
                        </Link>
                      ))
                    ) : (
                      <div className="p-4 text-center text-xs text-muted-foreground">
                        {isRTL ? `نتیجه‌ای برای "${globalSearch}" یافت نشد` : `No matches found for "${globalSearch}"`}
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className={cn("flex items-center gap-2 md:gap-6", isRTL ? "flex-row-reverse" : "")}>
            <Button variant="ghost" size="icon" onClick={toggleTheme} className="h-10 w-10 rounded-full bg-muted">
              {theme === 'light' ? <Moon className="h-4 w-4 text-primary" /> : <Sun className="h-4 w-4 text-primary" />}
            </Button>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative h-10 w-10 md:h-12 md:w-12 rounded-full bg-muted">
                  <Bell className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                  {unreadCount > 0 && (
                    <span className={cn("absolute top-1 h-4 w-4 rounded-full bg-destructive text-[10px] font-bold text-white flex items-center justify-center", isRTL ? "left-1" : "right-1")}>
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0" align={isRTL ? 'start' : 'end'}>
                <div className={cn("p-4 border-b flex items-center justify-between", isRTL ? "flex-row-reverse" : "")}>
                  <h4 className="font-semibold text-sm">{t.notifications}</h4>
                </div>
                <ScrollArea className="h-[350px]">
                  {notifications?.length ? notifications.map((notif) => (
                    <div key={notif.id} className="p-4 border-b group hover:bg-muted/50">
                      <p className={cn("text-xs font-medium", isRTL ? "text-right" : "text-start")}>{notif.message}</p>
                    </div>
                  )) : (
                    <div className="p-8 text-center text-xs text-muted-foreground italic">
                      {isRTL ? "اعلان جدیدی وجود ندارد" : "No notifications yet"}
                    </div>
                  )}
                </ScrollArea>
              </PopoverContent>
            </Popover>

            <Button variant="ghost" onClick={toggleLanguage} className={cn("flex items-center gap-2 h-10 px-3 md:px-4 rounded-full bg-muted", isRTL ? "flex-row-reverse" : "")}>
              <span className="text-lg md:text-xl">{language === 'en' ? '🇬🇧' : '🇮🇷'}</span>
              <span className="text-xs md:text-sm font-semibold hidden xs:inline-block">{language === 'en' ? 'EN' : 'FA'}</span>
              <ChevronDown className="h-3 w-3 md:h-4 md:w-4 opacity-50" />
            </Button>
            
            <div className={cn("flex items-center gap-2 md:gap-3", isRTL ? "flex-row-reverse" : "")}>
              <div className={cn("hidden md:flex flex-col", isRTL ? "text-right" : "text-start")}>
                <span className="text-sm font-bold truncate max-w-[100px]">{displayUser.name}</span>
                <span className="text-[10px] text-muted-foreground font-medium">{ROLE_LABELS[displayUser.role]}</span>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 md:h-12 md:w-12 rounded-full p-0">
                    <Avatar className="h-10 w-10 md:h-12 md:w-12 border-2 border-white dark:border-gray-800 shadow-sm">
                      <AvatarImage src={displayUser.avatar} alt={displayUser.name} />
                      <AvatarFallback>{displayUser.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align={isRTL ? 'start' : 'end'}>
                  <DropdownMenuLabel className="md:hidden">
                    <div className={cn("flex flex-col", isRTL ? "text-right" : "text-start")}>
                      <span className="text-sm font-bold">{displayUser.name}</span>
                      <span className="text-xs text-muted-foreground">{ROLE_LABELS[displayUser.role]}</span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="md:hidden" />
                  <DropdownMenuItem asChild>
                    <Link href="/settings" className={cn("flex items-center cursor-pointer", isRTL ? "flex-row-reverse justify-start" : "")}>
                      <UserIcon className={cn("h-4 w-4", isRTL ? "ml-2" : "mr-2")} /> <span>{t.profile}</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/settings?tab=system" className={cn("flex items-center cursor-pointer", isRTL ? "flex-row-reverse justify-start" : "")}>
                      <SettingsIcon className={cn("h-4 w-4", isRTL ? "ml-2" : "mr-2")} /> <span>{t.settings}</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className={cn("text-destructive cursor-pointer", isRTL ? "flex-row-reverse justify-start" : "")}>
                    <LogOut className={cn("h-4 w-4", isRTL ? "ml-2" : "mr-2")} /> <span>{t.logout}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
