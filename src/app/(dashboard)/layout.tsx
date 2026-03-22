"use client";

import { useEffect, use } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useUser, useAuth, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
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
  MessageSquare,
  Activity,
  Cpu,
  ShieldCheck,
  Trophy
} from "lucide-react";
import { signOut } from "firebase/auth";
import { doc } from "firebase/firestore";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: PlusCircle, label: "Add Subject", href: "/subjects/add" },
  { icon: CheckCircle2, label: "Update Progress", href: "/update-progress" },
  { icon: Target, label: "View Progress", href: "/progress" },
  { icon: Calendar, label: "Daily Tasks", href: "/daily-plan" },
  { icon: Zap, label: "Stress Level", href: "/stress-meter" },
  { icon: BarChart2, label: "Analytics", href: "/analytics" },
  { icon: FileText, label: "Weekly Reflection", href: "/reflection" },
  { icon: MessageSquare, label: "AI Assistant", href: "/ai-assistant" },
];

export default function DashboardLayout({
  children,
  params,
}: { 
  children: React.ReactNode;
  params: Promise<any>;
}) {
  // In Next.js 15 Client Components, params must be unwrapped using React.use()
  // This prevents the "params are being enumerated" warning.
  use(params);

  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const pathname = usePathname();

  const statsDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, "users", user.uid, "stats", "main");
  }, [firestore, user]);

  const { data: stats } = useDoc(statsDocRef);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push("/login");
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <div className="relative">
          <BrainCircuit className="h-24 w-24 text-primary animate-pulse" />
          <div className="absolute -inset-16 bg-primary/10 rounded-full blur-[100px] animate-pulse" />
        </div>
        <div className="mt-16 flex items-center gap-4 text-primary/40 font-black tracking-[0.8em] uppercase text-[10px]">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading Workspace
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
      <div className="flex min-h-screen bg-background w-full selection:bg-primary/30">
        <Sidebar className="border-r border-white/5 bg-black/40 backdrop-blur-3xl transition-all duration-300">
          <SidebarHeader className="p-8 pb-4">
            <Link href="/dashboard" className="flex flex-col gap-6 group">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="p-3 bg-gradient-to-br from-blue-600 to-cyan-500 rounded-2xl shadow-[0_0_30px_rgba(37,99,235,0.3)] group-hover:rotate-6 transition-all duration-300 relative z-10">
                    <BrainCircuit className="h-6 w-6 text-white" />
                  </div>
                  <div className="absolute -inset-2 bg-primary/20 rounded-full blur-xl animate-pulse" />
                </div>
                <div className="flex flex-col">
                  <span className="text-2xl font-black text-white font-headline tracking-tighter leading-none">ExamSmart</span>
                  <span className="text-[8px] font-black text-primary/60 uppercase tracking-[0.6em] mt-1.5 font-body">Planner</span>
                </div>
              </div>
              
              <div className="glass-morphism rounded-2xl p-4 flex items-center gap-3 bg-white/[0.02]">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,1)]" />
                <span className="text-[9px] font-black text-white/40 uppercase tracking-[0.4em]">Online</span>
              </div>
            </Link>
          </SidebarHeader>

          <SidebarContent className="px-6 py-10 flex flex-col">
            <SidebarGroup className="flex-1">
              <SidebarGroupLabel className="px-2 mb-8 text-[9px] font-black uppercase tracking-[0.6em] text-primary/60">Navigation</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-4">
                  {navItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton 
                        asChild 
                        isActive={pathname === item.href}
                        className={cn(
                          "h-12 rounded-2xl px-4 transition-all duration-300 font-black text-[10px] uppercase tracking-widest group/nav",
                          pathname === item.href 
                            ? "bg-primary text-white shadow-[0_10px_20px_-5px_rgba(14,165,233,0.4)]" 
                            : "hover:bg-white/[0.05] text-white/50 hover:text-white"
                        )}
                      >
                        <Link href={item.href} className="flex items-center w-full">
                          <item.icon className={cn(
                            "h-5 w-5 mr-3 shrink-0 transition-all duration-300 group-hover/nav:scale-110",
                            pathname === item.href ? "text-white" : "text-primary/40 group-hover/nav:text-primary"
                          )} />
                          <span className="flex-1 truncate">{item.label}</span>
                          {pathname === item.href && (
                            <ChevronRight className="h-3 w-3 text-white/50 animate-in slide-in-from-left-2 duration-300" />
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup className="mt-auto pt-8">
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton 
                    onClick={handleLogout} 
                    className="h-12 rounded-2xl text-destructive/60 hover:bg-destructive/10 hover:text-destructive font-black text-[9px] uppercase tracking-[0.3em] transition-all duration-300 group/logout mt-8"
                  >
                    <LogOut className="h-4 w-4 mr-3 transition-transform group-logout:-translate-x-1" />
                    Logout
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
              
              <div className="mt-6 flex items-center justify-between opacity-10">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-3 w-3" />
                  <span className="text-[7px] font-black uppercase tracking-[0.4em]">Secure Session</span>
                </div>
              </div>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <SidebarInset className="flex flex-col bg-transparent relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none opacity-30" />
          
          <header className="flex h-20 items-center border-b border-white/5 px-8 md:px-12 bg-black/40 backdrop-blur-3xl sticky top-0 z-40">
            <div className="flex items-center gap-8">
              <SidebarTrigger className="hover:bg-white/5 text-muted-foreground hover:text-primary rounded-xl h-10 w-10 transition-all duration-300" />
              <div className="flex flex-col">
                <div className="text-[9px] font-black text-primary/40 uppercase tracking-[0.4em] mb-1 font-body leading-none">Planner</div>
                <div className="text-xs font-black text-white tracking-tight uppercase tracking-widest">
                  {navItems.find(item => item.href === pathname)?.label || "Workspace"}
                </div>
              </div>
            </div>

            <div className="ml-auto flex items-center gap-8">
              {stats && (
                <div className="hidden sm:flex items-center gap-3 px-4 py-2 rounded-full glass-morphism border-primary/20 bg-primary/5 animate-in fade-in zoom-in-95">
                  <Trophy className="h-3.5 w-3.5 text-primary" />
                  <span className="text-[9px] font-black text-primary uppercase tracking-[0.4em]">Lvl {stats.level}</span>
                </div>
              )}
              
              <ThemeToggle />
              
              <div className="h-6 w-px bg-white/5" />
              
              <div className="flex items-center gap-4">
                <div className="flex flex-col items-end">
                  <span className="text-[8px] font-black text-primary uppercase tracking-widest mb-1 leading-none">Account</span>
                  <span className="text-xs font-black text-white tracking-tighter">
                    {user.email?.split('@')[0]}
                  </span>
                </div>
                <div className="relative group cursor-pointer">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 p-[1px] shadow-xl transition-all group-hover:scale-105">
                    <div className="w-full h-full bg-background rounded-[9px] flex items-center justify-center">
                      <Cpu className="h-4 w-4 text-primary" />
                    </div>
                  </div>
                  <div className="absolute -top-1 -right-1 h-3 w-3 bg-emerald-500 rounded-full border-2 border-background shadow-[0_0_10px_rgba(16,185,129,0.8)]" />
                </div>
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto relative z-10 custom-scrollbar">
            <div key={pathname} className="page-transition h-full">
              {children}
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
