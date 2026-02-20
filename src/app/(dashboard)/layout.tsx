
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
  Zap,
  ChevronRight,
  MessageSquare
} from "lucide-react";
import { signOut } from "firebase/auth";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: PlusCircle, label: "Add Subject", href: "/subjects/add" },
  { icon: Target, label: "Subject Mastery", href: "/progress" },
  { icon: CheckCircle2, label: "Log Progress", href: "/update-progress" },
  { icon: Calendar, label: "Daily Load", href: "/daily-plan" },
  { icon: Zap, label: "Stress Meter", href: "/stress-meter" },
  { icon: BarChart2, label: "Analytics", href: "/analytics" },
  { icon: FileText, label: "Weekly Reflection", href: "/reflection" },
  { icon: MessageSquare, label: "AI Assistant", href: "/ai-assistant" },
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
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <div className="relative">
          <BrainCircuit className="h-16 w-16 text-primary animate-pulse" />
          <div className="absolute -inset-4 bg-primary/10 rounded-full blur-xl animate-pulse" />
        </div>
        <div className="mt-8 flex items-center gap-2 text-muted-foreground font-black tracking-widest uppercase text-[10px]">
          <Loader2 className="h-3 w-3 animate-spin" />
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
      <div className="flex min-h-screen bg-background w-full overflow-hidden">
        <Sidebar className="border-r border-border/50 bg-sidebar">
          <SidebarHeader className="p-6">
            <Link href="/dashboard" className="flex items-center gap-3 group px-2">
              <div className="p-2.5 bg-primary rounded-xl shadow-lg shadow-primary/30 group-hover:rotate-6 transition-all duration-300">
                <BrainCircuit className="h-6 w-6 text-primary-foreground" />
              </div>
              <span className="text-xl font-black text-foreground font-headline tracking-tight">ExamSmart</span>
            </Link>
          </SidebarHeader>
          <SidebarContent className="px-3">
            <SidebarGroup>
              <SidebarGroupLabel className="px-4 mb-4 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Study Operations</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-1.5">
                  {navItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton 
                        asChild 
                        isActive={pathname === item.href}
                        className={cn(
                          "h-11 rounded-xl px-4 transition-all duration-200 font-bold",
                          pathname === item.href 
                            ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 hover:bg-primary hover:text-primary-foreground" 
                            : "hover:bg-accent text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <Link href={item.href} className="flex items-center w-full">
                          <item.icon className={cn("h-4.5 w-4.5 mr-3 shrink-0", pathname === item.href ? "text-primary-foreground" : "text-primary")} />
                          <span className="flex-1">{item.label}</span>
                          {pathname === item.href && <ChevronRight className="h-3 w-3 opacity-50" />}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="p-6 border-t border-border/50">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  onClick={handleLogout} 
                  className="h-11 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive font-black transition-all duration-300"
                >
                  <LogOut className="h-4.5 w-4.5 mr-3" />
                  <span>Log Out</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="flex flex-col">
          <header className="flex h-16 items-center border-b border-border/50 px-6 bg-background/80 backdrop-blur-md sticky top-0 z-40">
            <SidebarTrigger className="hover:bg-accent rounded-lg h-9 w-9 transition-colors" />
            <div className="ml-6 font-black text-sm hidden sm:block text-muted-foreground uppercase tracking-widest">
              {navItems.find(item => item.href === pathname)?.label || "Workspace"}
            </div>
            <div className="ml-auto flex items-center gap-4">
              <ThemeToggle />
              <div className="h-8 w-px bg-border/50 mx-2 hidden md:block" />
              <div className="flex flex-col items-end hidden md:flex">
                <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1 text-right">Authenticated</span>
                <span className="text-sm font-bold text-foreground">
                  {user.email?.split('@')[0]}
                </span>
              </div>
            </div>
          </header>
          <main className="flex-1 bg-background">
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-500 h-full p-4 md:p-8">
              {children}
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
