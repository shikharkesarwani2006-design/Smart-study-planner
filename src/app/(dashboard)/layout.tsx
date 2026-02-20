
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
  FileText
} from "lucide-react";
import { signOut } from "firebase/auth";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: PlusCircle, label: "Add Subject", href: "/subjects/add" },
  { icon: Target, label: "Progress Tracking", href: "/progress" },
  { icon: Calendar, label: "Daily Tasks", href: "/daily-plan" },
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
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <BrainCircuit className="h-12 w-12 text-primary animate-pulse" />
          <p className="text-muted-foreground font-medium">Initializing your workspace...</p>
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
      <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 w-full transition-colors duration-300">
        <Sidebar className="border-r shadow-sm dark:bg-slate-900">
          <SidebarHeader className="p-6">
            <Link href="/dashboard" className="flex items-center gap-2">
              <BrainCircuit className="h-7 w-7 text-primary" />
              <span className="text-xl font-bold text-primary font-headline">ExamSmart</span>
            </Link>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel className="dark:text-slate-400">Navigation</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton 
                        asChild 
                        isActive={pathname === item.href}
                        tooltip={item.label}
                        className="dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Link href={item.href}>
                          <item.icon className="h-5 w-5" />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="p-4">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={handleLogout} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                  <LogOut className="h-5 w-5" />
                  <span>Logout</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="flex flex-col">
          <header className="flex h-16 items-center border-b px-6 bg-white dark:bg-slate-900 shrink-0 sticky top-0 z-10 transition-colors duration-300">
            <SidebarTrigger className="dark:text-slate-400" />
            <div className="ml-4 font-semibold text-lg hidden sm:block dark:text-slate-100">
              {navItems.find(item => item.href === pathname)?.label || "Planner"}
            </div>
            <div className="ml-auto flex items-center gap-4">
              <ThemeToggle />
              <div className="text-sm font-medium text-muted-foreground hidden sm:block dark:text-slate-400">
                {user.email}
              </div>
            </div>
          </header>
          <main className="flex-1 overflow-auto bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
