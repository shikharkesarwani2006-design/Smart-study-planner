"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useUser, useAuth } from "@/firebase";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarFooter, 
  SidebarGroup, 
  SidebarGroupContent, 
  SidebarGroupLabel, 
  SidebarHeader, 
  SidebarInset, 
  SidebarMenu, 
  SidebarMenuButton, 
  SidebarMenuItem, 
  SidebarProvider, 
  SidebarTrigger 
} from "@/components/ui/sidebar";
import { 
  LayoutDashboard, 
  BarChart2, 
  Calendar, 
  LogOut, 
  BrainCircuit, 
  PlusCircle, 
  Target,
  FileText,
  Loader2,
  CheckCircle2,
  Zap
} from "lucide-react";
import { signOut } from "firebase/auth";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: PlusCircle, label: "Add Subject", href: "/subjects/add" },
  { icon: Target, label: "Progress Tracking", href: "/progress" },
  { icon: CheckCircle2, label: "Update Progress", href: "/update-progress" },
  { icon: Calendar, label: "Daily Tasks", href: "/daily-plan" },
  { icon: Zap, label: "Stress Meter", href: "/stress-meter" },
  { icon: BarChart2, label: "Analytics", href: "/analytics" },
  { icon: FileText, label: "Weekly Reflection", href: "/reflection" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push("/login");
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950">
        <BrainCircuit className="h-16 w-16 text-primary animate-pulse mb-6" />
        <div className="flex items-center gap-2 text-slate-500 font-bold tracking-widest uppercase text-xs">
          <Loader2 className="h-4 w-4 animate-spin" />
          Synchronizing Workspace
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await signOut(auth);
    router.push("/");
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 w-full transition-colors duration-500 overflow-hidden">
        <Sidebar className="border-r border-slate-200 dark:border-slate-800 shadow-sm dark:bg-slate-900">
          <SidebarHeader className="p-8">
            <Link href="/dashboard" className="flex items-center gap-3 group">
              <div className="p-2 bg-primary rounded-2xl shadow-lg shadow-primary/20 group-hover:rotate-12 transition-transform">
                <BrainCircuit className="h-6 w-6 text-white" />
              </div>
              <span className="text-2xl font-black text-slate-900 dark:text-slate-50 font-headline tracking-tighter">ExamSmart</span>
            </Link>
          </SidebarHeader>
          <SidebarContent className="px-4">
            <SidebarGroup>
              <SidebarGroupLabel className="px-4 mb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">Main Navigation</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-2">
                  {navItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton 
                        asChild 
                        isActive={pathname === item.href}
                        tooltip={item.label}
                        className="h-11 rounded-2xl px-4 transition-all data-[active=true]:bg-primary data-[active=true]:text-white dark:data-[active=true]:text-white font-bold"
                      >
                        <Link href={item.href}>
                          <item.icon className="h-5 w-5 mr-3" />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="p-6 border-t border-slate-50 dark:border-slate-800">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  onClick={handleLogout} 
                  className="h-12 rounded-2xl text-destructive hover:bg-destructive/10 dark:hover:bg-destructive/20 font-black transition-colors"
                >
                  <LogOut className="h-5 w-5 mr-3" />
                  <span>Terminate Session</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="flex flex-col overflow-hidden">
          <header className="flex h-20 items-center border-b border-slate-100 dark:border-slate-800 px-8 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shrink-0 sticky top-0 z-50 transition-all">
            <SidebarTrigger className="hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors" />
            <div className="ml-6 font-black text-xl hidden sm:block text-slate-900 dark:text-slate-50 tracking-tight">
              {navItems.find(item => item.href === pathname)?.label || "Workspace"}
            </div>
            <div className="ml-auto flex items-center gap-6">
              <ThemeToggle />
              <div className="flex flex-col items-end hidden md:flex">
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Authenticated</span>
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  {user.email?.split('@')[0]}
                </span>
              </div>
            </div>
          </header>
          <main className="flex-1 overflow-y-auto overflow-x-hidden bg-slate-50/50 dark:bg-slate-950 scroll-smooth">
            <div className="animate-in fade-in duration-700 h-full">
              {children}
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}