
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
  UserCircle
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
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useFirebase, useCollection, useMemoFirebase, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { collection, query, orderBy, limit, doc } from 'firebase/firestore';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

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
  const [globalSearch, setGlobalSearch] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Notifications Fetching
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

  // Global Patient Search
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

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 border-r bg-sidebar md:block">
        <SidebarNav role={displayUser.role} />
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex h-16 items-center justify-between border-b bg-card px-4 md:px-6">
          <div className="flex items-center gap-4">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <SidebarNav role={displayUser.role} />
              </SheetContent>
            </Sheet>
            
            <div className="relative hidden md:block w-72">
              <Popover open={isSearchOpen && globalSearch.length >= 2} onOpenChange={setIsSearchOpen}>
                <PopoverTrigger asChild>
                  <div className="relative w-full">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search patients..."
                      className="pl-8 bg-muted/50"
                      value={globalSearch}
                      onChange={(e) => {
                        setGlobalSearch(e.target.value);
                        setIsSearchOpen(true);
                      }}
                      onFocus={() => setIsSearchOpen(true)}
                    />
                  </div>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-2" align="start" onOpenAutoFocus={(e) => e.preventDefault()}>
                  <div className="space-y-1">
                    <h5 className="text-[10px] uppercase font-bold text-muted-foreground px-2 py-1 tracking-wider">Patient Results</h5>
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
                            <div className="flex flex-col">
                              <span className="text-sm font-medium">{p.fullName}</span>
                              <span className="text-[10px] text-muted-foreground">{p.phoneNumber}</span>
                            </div>
                          </div>
                          <ChevronRight className="h-3 w-3 text-muted-foreground" />
                        </Link>
                      ))
                    ) : (
                      <div className="p-4 text-center text-xs text-muted-foreground">
                        No matches found for "{globalSearch}"
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Notifications Bell */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative h-10 w-10">
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute right-2 top-2 h-4 w-4 rounded-full bg-destructive text-[10px] font-bold text-white flex items-center justify-center animate-pulse">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0" align="end">
                <div className="p-4 border-b flex items-center justify-between">
                  <h4 className="font-semibold text-sm">Notifications</h4>
                  {unreadCount > 0 && (
                    <Badge variant="secondary" className="text-[10px]">
                      {unreadCount} New
                    </Badge>
                  )}
                </div>
                <ScrollArea className="h-[350px]">
                  {isLoadingNotifications ? (
                    <div className="flex items-center justify-center h-20">
                      <p className="text-xs text-muted-foreground">Syncing alerts...</p>
                    </div>
                  ) : notifications && notifications.length > 0 ? (
                    <div className="flex flex-col">
                      {notifications.map((notif) => (
                        <div 
                          key={notif.id} 
                          className={`p-4 border-b group hover:bg-muted/50 transition-colors ${!notif.isRead ? 'bg-primary/5' : ''}`}
                        >
                          <div className="flex gap-3">
                            <div className="mt-1">
                              <Info className={`h-4 w-4 ${!notif.isRead ? 'text-primary' : 'text-muted-foreground'}`} />
                            </div>
                            <div className="flex-1 space-y-1">
                              <p className={`text-xs leading-tight ${!notif.isRead ? 'font-semibold' : 'text-muted-foreground'}`}>
                                {notif.message}
                              </p>
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {notif.createdAt?.toDate ? notif.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                                </span>
                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  {!notif.isRead && (
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      className="h-6 w-6"
                                      onClick={() => markAsRead(notif.id)}
                                    >
                                      <Check className="h-3 w-3 text-primary" />
                                    </Button>
                                  )}
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-6 w-6"
                                    onClick={() => deleteNotification(notif.id)}
                                  >
                                    <Trash2 className="h-3 w-3 text-destructive" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-40 text-muted-foreground gap-2">
                      <Bell className="h-8 w-8 opacity-20" />
                      <p className="text-xs italic">All caught up!</p>
                    </div>
                  )}
                </ScrollArea>
                <div className="p-2 border-t text-center">
                  <Button variant="ghost" size="sm" className="w-full text-xs text-primary" asChild>
                    <Link href="/settings">Notification Settings</Link>
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                  <Avatar>
                    <AvatarImage src={displayUser.avatar} alt={displayUser.name} />
                    <AvatarFallback>{displayUser.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{displayUser.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {ROLE_LABELS[displayUser.role]}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/settings">
                    <UserIcon className="mr-2 h-4 w-4" />
                    <span>Profile</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings">
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
