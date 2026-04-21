"use client"

import React, { useState } from 'react';
import { SidebarNav } from './sidebar-nav';
import { UserRole, ROLE_LABELS } from '@/lib/constants';
import { 
  Bell, 
  Search, 
  Menu, 
  LogOut,
  User as UserIcon,
  Settings,
  Check,
  Trash2,
  Clock,
  Info,
  ChevronRight,
  UserCircle,
  Globe,
  ChevronDown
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/avatar';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useFirebase, useCollection, useMemoFirebase, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { collection, query, orderBy, limit, doc } from 'firebase/firestore';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useLanguage } from '@/components/language-context';

interface DashboardShellProps {
  children: React.ReactNode;
  user: {
    name: string;
    role: UserRole;
    avatar?: string;
  };
}

export function DashboardShell({ children, user: displayUser }: DashboardShellProps) {
  const { firestore, auth, user } = useFirebase();
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();
  const [globalSearch, setGlobalSearch] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const notificationsRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users', user.uid, 'notifications');
  }, [firestore, user]);

  const notificationsQuery = useMemoFirebase(() => {
    if (!notificationsRef) return null;
    return query(notificationsRef, orderBy('createdAt', 'desc'), limit(10));
  }, [notificationsRef]);

  const { data: notifications, isLoading: isLoadingNotifications } = useCollection(notificationsQuery);
  const unreadCount = notifications?.filter(n => !n.isRead).length || 0;

  const patientsRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'patients');
  }, [firestore, user]);

  const { data: allPatients } = useCollection(patientsRef);

  const searchResults = globalSearch.length >= 2 
    ? allPatients?.filter(p => p.fullName.toLowerCase().includes(globalSearch.toLowerCase())).slice(0, 5) 
    : [];

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/');
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const markAsRead = (notificationId: string) => {
    if (!firestore || !user) return;
    const notificationDoc = doc(firestore, 'users', user.uid, 'notifications', notificationId);
    updateDocumentNonBlocking(notificationDoc, { isRead: true });
  };

  const deleteNotification = (notificationId: string) => {
    if (!firestore || !user) return;
    const notificationDoc = doc(firestore, 'users', user.uid, 'notifications', notificationId);
    deleteDocumentNonBlocking(notificationDoc);
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'fa' : 'en');
  };

  return (
    <div className={`flex min-h-screen bg-[#F8FAFC] ${language === 'fa' ? 'font-farsi' : ''}`}>
      <aside className={`hidden w-64 border-r bg-white md:block`}>
        <SidebarNav role={displayUser.role} />
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-20 items-center justify-between bg-white px-8">
          <div className="flex flex-1 items-center gap-4">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side={language === 'fa' ? 'right' : 'left'} className="w-64 p-0">
                <SidebarNav role={displayUser.role} />
              </SheetContent>
            </Sheet>
            
            <div className="relative w-full max-w-md">
              <Popover open={isSearchOpen && globalSearch.length >= 2} onOpenChange={setIsSearchOpen}>
                <PopoverTrigger asChild>
                  <div className="relative w-full">
                    <Search className={`absolute ${language === 'fa' ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`} />
                    <Input
                      type="search"
                      placeholder={t.searchPatients}
                      className={`${language === 'fa' ? 'pr-12' : 'pl-12'} h-12 bg-[#F1F5F9] border-none rounded-full`}
                      value={globalSearch}
                      onChange={(e) => {
                        setGlobalSearch(e.target.value);
                        setIsSearchOpen(true);
                      }}
                      onFocus={() => setIsSearchOpen(true)}
                    />
                  </div>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-2" align={language === 'fa' ? 'end' : 'start'} onOpenAutoFocus={(e) => e.preventDefault()}>
                  <div className="space-y-1">
                    <h5 className="text-[10px] uppercase font-bold text-muted-foreground px-2 py-1 tracking-wider">{language === 'fa' ? 'نتایج بیمار' : 'Patient Results'}</h5>
                    {searchResults && searchResults.length > 0 ? (
                      searchResults.map((p) => (
                        <Link 
                          key={p.id} 
                          href="/patients" 
                          className="flex items-center justify-between p-2 rounded-md hover:bg-muted transition-colors"
                          onClick={() => {
                            setGlobalSearch('');
                            setIsSearchOpen(false);
                          }}
                        >
                          <div className="flex items-center gap-3">
                            <UserCircle className="h-4 w-4 text-primary" />
                            <div className="flex flex-col text-start">
                              <span className="text-sm font-medium">{p.fullName}</span>
                              <span className="text-[10px] text-muted-foreground">{p.phoneNumber}</span>
                            </div>
                          </div>
                          <ChevronRight className={`h-3 w-3 text-muted-foreground ${language === 'fa' ? 'rotate-180' : ''}`} />
                        </Link>
                      ))
                    ) : (
                      <div className="p-4 text-center text-xs text-muted-foreground">
                        {language === 'fa' ? `نتیجه‌ای برای "${globalSearch}" یافت نشد` : `No matches found for "${globalSearch}"`}
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative h-12 w-12 rounded-full bg-[#F1F5F9]">
                  <Bell className="h-5 w-5 text-primary" />
                  {unreadCount > 0 && (
                    <span className={`absolute ${language === 'fa' ? 'left-2' : 'right-2'} top-2 h-4 w-4 rounded-full bg-destructive text-[10px] font-bold text-white flex items-center justify-center`}>
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0" align={language === 'fa' ? 'start' : 'end'}>
                <div className="p-4 border-b flex items-center justify-between">
                  <h4 className="font-semibold text-sm">{t.notifications}</h4>
                </div>
                <ScrollArea className="h-[350px]">
                  {notifications?.length ? notifications.map((notif) => (
                    <div key={notif.id} className="p-4 border-b group hover:bg-muted/50">
                      <p className="text-xs font-medium">{notif.message}</p>
                    </div>
                  )) : (
                    <div className="p-8 text-center text-xs text-muted-foreground italic">
                      No notifications yet
                    </div>
                  )}
                </ScrollArea>
              </PopoverContent>
            </Popover>

            <Button variant="ghost" onClick={toggleLanguage} className="flex items-center gap-2 h-10 px-4 rounded-full bg-[#F1F5F9]">
              <span className="text-xl">{language === 'en' ? '🇬🇧' : '🇮🇷'}</span>
              <span className="text-sm font-semibold">{language === 'en' ? 'English' : 'Farsi'}</span>
              <ChevronDown className="h-4 w-4 opacity-50" />
            </Button>
            
            <div className="flex items-center gap-3">
              <div className="flex flex-col text-right">
                <span className="text-sm font-bold">{displayUser.name}</span>
                <span className="text-xs text-muted-foreground font-medium">{ROLE_LABELS[displayUser.role]}</span>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-12 w-12 rounded-full p-0">
                    <Avatar className="h-12 w-12 border-2 border-white shadow-sm">
                      <AvatarImage src={displayUser.avatar} alt={displayUser.name} />
                      <AvatarFallback>{displayUser.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end">
                  <DropdownMenuItem asChild>
                    <Link href="/settings" className="flex items-center">
                      <UserIcon className="mr-2 h-4 w-4" /> <span>{t.profile}</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                    <LogOut className="mr-2 h-4 w-4" /> <span>{t.logout}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-8">
          {children}
        </main>
      </div>
    </div>
  );
}