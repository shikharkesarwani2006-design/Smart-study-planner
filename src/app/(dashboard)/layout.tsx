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
          <BrainCircuit className="h-24 w-24 text-primary animate-pulse" />
          <div className="absolute -inset-16 bg-primary/10 rounded-full blur-[100px] animate-pulse" />
        </div>
        <div className="mt-16 flex items-center gap-4 text-primary/40 font-black tracking-[0.8em] uppercase text-[10px]">
          <Loader2 className="h-5 w-5 animate-spin" />
          Syncing Neural Context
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
        <Sidebar className="border-r border-white/5 bg-black/40 backdrop-blur-3xl transition-all duration-500">
          <SidebarHeader className="p-12 pb-8">
            <Link href="/dashboard" className="flex flex-col gap-8 group">
              <div className="flex items-center gap-5">
                <div className="relative">
                  <div className="p-4 bg-gradient-to-br from-blue-600 to-cyan-500 rounded-[24px] shadow-[0_0_40px_rgba(37,99,235,0.4)] group-hover:rotate-12 transition-all duration-500 relative z-10">
                    <BrainCircuit className="h-8 w-8 text-white" />
                  </div>
                  <div className="absolute -inset-4 bg-primary/20 rounded-full blur-2xl animate-pulse" />
                </div>
                <div className="flex flex-col">
                  <span className="text-3xl font-black text-white font-headline tracking-tighter leading-none">ExamSmart</span>
                  <span className="text-[8px] font-black text-primary/60 uppercase tracking-[0.6em] mt-2 font-body">Funded v2.5.0</span>
                </div>
              </div>
              
              <div className="glass-morphism rounded-[24px] p-6 flex items-center gap-4 bg-white/[0.01]">
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_15px_rgba(16,185,129,1)]" />
                <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">Neural Link: Active</span>
              </div>
            </Link>
          </SidebarHeader>

          <SidebarContent className="px-8 py-8">
            <SidebarGroup>
              <SidebarGroupLabel className="px-4 mb-10 text-[10px] font-black uppercase tracking-[0.8em] text-white/10">Mainframe Ops</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-4">
                  {navItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton 
                        asChild 
                        isActive={pathname === item.href}
                        className={cn(
                          "h-16 rounded-[24px] px-8 transition-all duration-500 font-black text-[11px] uppercase tracking-widest group/nav",
                          pathname === item.href 
                            ? "bg-primary text-white shadow-[0_20px_40px_-10px_rgba(14,165,233,0.4)] hover:bg-primary hover:text-white" 
                            : "hover:bg-white/[0.02] text-white/30 hover:text-white"
                        )}
                      >
                        <Link href={item.href} className="flex items-center w-full">
                          <item.icon className={cn(
                            "h-6 w-6 mr-6 shrink-0 transition-all duration-500 group-hover/nav:scale-110",
                            pathname === item.href ? "text-white" : "text-primary/20 group-hover/nav:text-primary"
                          )} />
                          <span className="flex-1">{item.label}</span>
                          {pathname === item.href && (
                            <ChevronRight className="h-4 w-4 text-white/50 animate-in slide-in-from-left-2 duration-500" />
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="p-12 border-t border-white/5 bg-white/[0.01]">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  onClick={handleLogout} 
                  className="h-16 rounded-[24px] text-destructive/40 hover:bg-destructive/10 hover:text-destructive font-black text-[10px] uppercase tracking-[0.4em] transition-all duration-500 group/logout"
                >
                  <LogOut className="h-5 w-5 mr-6 transition-transform group-hover/logout:-translate-x-2" />
                  Terminate Session
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
            
            <div className="mt-10 pt-10 flex items-center justify-between border-t border-white/5 opacity-10">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-4 w-4" />
                <span className="text-[8px] font-black uppercase tracking-[0.4em]">Secure Deployment</span>
              </div>
            </div>
          </SidebarFooter>
        </Sidebar>

        <SidebarInset className="flex flex-col bg-transparent relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none opacity-30" />
          
          <header className="flex h-24 items-center border-b border-white/5 px-12 md:px-20 bg-black/20 backdrop-blur-3xl sticky top-0 z-40">
            <div className="flex items-center gap-12">
              <SidebarTrigger className="hover:bg-white/5 text-muted-foreground hover:text-primary rounded-[20px] h-12 w-12 transition-all duration-500" />
              <div className="flex flex-col">
                <div className="text-[10px] font-black text-primary/40 uppercase tracking-[0.6em] mb-2 font-body leading-none">Global Terminal</div>
                <div className="text-sm font-black text-white tracking-tight uppercase tracking-widest">
                  {navItems.find(item => item.href === pathname)?.label || "Mainframe"}
                </div>
              </div>
            </div>

            <div className="ml-auto flex items-center gap-12">
              <div className="hidden xl:flex items-center gap-4 px-6 py-3 rounded-full glass-morphism border-white/5 bg-white/[0.01]">
                <Activity className="h-4 w-4 text-emerald-500 animate-pulse" />
                <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em]">Integrity: 100% Sync</span>
              </div>
              
              <ThemeToggle />
              
              <div className="h-8 w-px bg-white/5" />
              
              <div className="flex items-center gap-6">
                <div className="flex flex-col items-end">
                  <span className="text-[9px] font-black text-primary uppercase tracking-widest mb-1 leading-none">Authorized</span>
                  <span className="text-sm font-black text-white tracking-tighter">
                    {user.email?.split('@')[0]}
                  </span>
                </div>
                <div className="relative group cursor-pointer">
                  <div className="h-12 w-12 rounded-[20px] bg-gradient-to-br from-blue-600 to-cyan-500 p-[1px] shadow-2xl transition-all group-hover:scale-110">
                    <div className="w-full h-full bg-[#02040a] rounded-[19px] flex items-center justify-center">
                      <Cpu className="h-5 w-5 text-primary" />
                    </div>
                  </div>
                  <div className="absolute -top-1 -right-1 h-4 w-4 bg-emerald-500 rounded-full border-2 border-[#02040a] shadow-[0_0_15px_rgba(16,185,129,0.8)]" />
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