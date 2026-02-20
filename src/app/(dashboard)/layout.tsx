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
  MessageSquare,
  Activity,
  Cpu,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import { signOut } from "firebase/auth";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const navItems = [
  { icon: LayoutDashboard, label: "Command Center", href: "/dashboard" },
  { icon: PlusCircle, label: "Init Module", href: "/subjects/add" },
  { icon: Target, label: "Mastery Index", href: "/progress" },
  { icon: CheckCircle2, label: "Log Operational", href: "/update-progress" },
  { icon: Calendar, label: "Mission Agenda", href: "/daily-plan" },
  { icon: Zap, label: "Stress Pulse", href: "/stress-meter" },
  { icon: BarChart2, label: "Intelligence", href: "/analytics" },
  { icon: FileText, label: "Strategic Review", href: "/reflection" },
  { icon: MessageSquare, label: "AI Oracle", href: "/ai-assistant" },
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
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#02040a]">
        <div className="relative">
          <BrainCircuit className="h-20 w-20 text-primary animate-pulse" />
          <div className="absolute -inset-10 bg-primary/20 rounded-full blur-3xl animate-pulse" />
        </div>
        <div className="mt-12 flex items-center gap-3 text-primary font-black tracking-[0.5em] uppercase text-[9px]">
          <Loader2 className="h-4 w-4 animate-spin" />
          Syncing Neural Layer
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
      <div className="flex min-h-screen bg-[#02040a] w-full overflow-hidden selection:bg-primary/30">
        <Sidebar className="border-r border-white/5 bg-black/40 backdrop-blur-3xl transition-all duration-300">
          <SidebarHeader className="p-8">
            <Link href="/dashboard" className="flex flex-col gap-6 group">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="p-3 bg-gradient-to-br from-blue-600 to-cyan-500 rounded-2xl shadow-[0_0_25px_rgba(37,99,235,0.4)] group-hover:rotate-12 transition-all duration-300 relative z-10">
                    <BrainCircuit className="h-6 w-6 text-white" />
                  </div>
                  <div className="absolute -inset-2 bg-primary/20 rounded-2xl blur-lg animate-pulse" />
                </div>
                <div className="flex flex-col">
                  <span className="text-2xl font-black text-white font-headline tracking-tighter leading-none">ExamSmart</span>
                  <span className="text-[7px] font-black text-primary/60 uppercase tracking-[0.5em] mt-1.5">v2.5 Intelligence Layer</span>
                </div>
              </div>
              
              <div className="glass-morphism rounded-2xl p-4 flex items-center gap-3 bg-white/[0.01]">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.8)]" />
                <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">Neural Link: Active</span>
              </div>
            </Link>
          </SidebarHeader>

          <SidebarContent className="px-6 py-4">
            <SidebarGroup>
              <SidebarGroupLabel className="px-4 mb-6 text-[9px] font-black uppercase tracking-[0.5em] text-muted-foreground/10">Operations</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-2.5">
                  {navItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton 
                        asChild 
                        isActive={pathname === item.href}
                        className={cn(
                          "h-14 rounded-[18px] px-6 transition-all duration-300 font-black text-[10px] uppercase tracking-wider group/nav",
                          pathname === item.href 
                            ? "bg-primary text-white shadow-[0_0_25px_rgba(14,165,233,0.3)] hover:bg-primary hover:text-white" 
                            : "hover:bg-white/[0.03] text-muted-foreground/60 hover:text-white"
                        )}
                      >
                        <Link href={item.href} className="flex items-center w-full">
                          <item.icon className={cn(
                            "h-5 w-5 mr-5 shrink-0 transition-all duration-300 group-hover/nav:scale-110",
                            pathname === item.href ? "text-white" : "text-primary/40 group-hover/nav:text-primary"
                          )} />
                          <span className="flex-1 tracking-widest">{item.label}</span>
                          {pathname === item.href && (
                            <div className="relative flex items-center justify-center">
                              <ChevronRight className="h-3.5 w-3.5 text-white/50" />
                              <div className="absolute -right-1.5 w-1 h-1 rounded-full bg-white shadow-[0_0_8px_white] animate-pulse" />
                            </div>
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="p-8 border-t border-white/5 bg-white/[0.01]">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  onClick={handleLogout} 
                  className="h-14 rounded-[18px] text-destructive/50 hover:bg-destructive/10 hover:text-destructive font-black text-[9px] uppercase tracking-[0.3em] transition-all duration-300 group/logout"
                >
                  <LogOut className="h-4 w-4 mr-5 transition-transform group-hover/logout:-translate-x-1" />
                  Terminate Link
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
            
            <div className="mt-6 pt-6 flex items-center justify-between border-t border-white/5">
              <div className="flex items-center gap-2 px-2">
                <ShieldCheck className="h-3 w-3 text-primary/40" />
                <span className="text-[7px] font-black text-muted-foreground/10 uppercase tracking-[0.3em]">Operational Security v2</span>
              </div>
            </div>
          </SidebarFooter>
        </Sidebar>

        <SidebarInset className="flex flex-col bg-transparent relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none opacity-40" />
          
          <header className="flex h-20 items-center border-b border-white/5 px-10 bg-black/20 backdrop-blur-3xl sticky top-0 z-40">
            <div className="flex items-center gap-8">
              <SidebarTrigger className="hover:bg-white/5 text-muted-foreground hover:text-primary rounded-xl h-10 w-10 transition-all duration-300" />
              <div className="flex flex-col">
                <div className="text-[9px] font-black text-primary uppercase tracking-[0.5em] leading-none mb-1.5">Operational Interface</div>
                <div className="text-xs font-black text-white/30 tracking-tight uppercase">
                  {navItems.find(item => item.href === pathname)?.label || "Mainframe"}
                </div>
              </div>
            </div>

            <div className="ml-auto flex items-center gap-8">
              <div className="hidden lg:flex items-center gap-3 px-5 py-2 rounded-2xl glass-morphism border-white/5 bg-white/[0.01]">
                <Activity className="h-3.5 w-3.5 text-emerald-500 animate-pulse" />
                <span className="text-[9px] font-black text-white/30 uppercase tracking-[0.3em]">Network Integrity: 100%</span>
              </div>
              
              <ThemeToggle />
              
              <div className="h-6 w-px bg-white/5" />
              
              <div className="flex items-center gap-5">
                <div className="flex flex-col items-end">
                  <span className="text-[8px] font-black text-primary uppercase tracking-widest leading-none mb-1">Authenticated</span>
                  <span className="text-xs font-black text-white tracking-tight">
                    {user.email?.split('@')[0]}
                  </span>
                </div>
                <div className="relative group">
                  <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 p-[1px] shadow-[0_0_15px_rgba(37,99,235,0.3)] transition-transform group-hover:scale-105">
                    <div className="w-full h-full bg-[#02040a] rounded-[15px] flex items-center justify-center">
                      <Cpu className="h-4 w-4 text-primary" />
                    </div>
                  </div>
                  <div className="absolute -top-1 -right-1 h-3 w-3 bg-emerald-500 rounded-full border-2 border-[#02040a] shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                </div>
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto relative z-10 custom-scrollbar">
            <div key={pathname} className="page-transition h-full p-8 md:p-12 lg:p-16">
              {children}
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}