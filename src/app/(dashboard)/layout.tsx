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
  ShieldCheck
} from "lucide-react";
import { signOut } from "firebase/auth";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const navItems = [
  { icon: LayoutDashboard, label: "Overview", href: "/dashboard" },
  { icon: PlusCircle, label: "Add Subject", href: "/subjects/add" },
  { icon: Target, label: "Mastery Index", href: "/progress" },
  { icon: CheckCircle2, label: "Log Progress", href: "/update-progress" },
  { icon: Calendar, label: "Daily Ops", href: "/daily-plan" },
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
          <div className="absolute -inset-8 bg-primary/20 rounded-full blur-3xl animate-pulse" />
        </div>
        <div className="mt-12 flex items-center gap-3 text-primary font-black tracking-[0.4em] uppercase text-[10px]">
          <Loader2 className="h-4 w-4 animate-spin" />
          Initializing Neural Link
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
        <Sidebar className="border-r border-white/5 bg-black/40 backdrop-blur-3xl transition-all duration-500 hover:bg-black/60">
          <SidebarHeader className="p-10">
            <Link href="/dashboard" className="flex flex-col gap-6 group">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gradient-to-br from-blue-600 to-cyan-500 rounded-2xl shadow-[0_0_25px_rgba(37,99,235,0.4)] group-hover:rotate-12 transition-all duration-500">
                  <BrainCircuit className="h-6 w-6 text-white" />
                </div>
                <div className="flex flex-col">
                  <span className="text-2xl font-black text-white font-headline tracking-tighter leading-none">ExamSmart</span>
                  <span className="text-[8px] font-black text-primary/60 uppercase tracking-[0.4em] mt-1.5">v2.0 Neural Layer</span>
                </div>
              </div>
              
              <div className="glass-morphism rounded-2xl p-4 flex items-center gap-3 border-white/5 bg-white/[0.02]">
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.8)]" />
                <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">Link Optimized</span>
              </div>
            </Link>
          </SidebarHeader>

          <SidebarContent className="px-6 py-4">
            <SidebarGroup>
              <SidebarGroupLabel className="px-4 mb-6 text-[10px] font-black uppercase tracking-[0.4em] text-muted-foreground/20">Operations Terminal</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-3">
                  {navItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton 
                        asChild 
                        isActive={pathname === item.href}
                        className={cn(
                          "h-14 rounded-[18px] px-6 transition-all duration-500 font-black text-[11px] uppercase tracking-wider group/nav",
                          pathname === item.href 
                            ? "bg-primary text-white shadow-[0_0_20px_rgba(14,165,233,0.4)] hover:bg-primary hover:text-white" 
                            : "hover:bg-white/[0.04] text-muted-foreground/60 hover:text-white"
                        )}
                      >
                        <Link href={item.href} className="flex items-center w-full">
                          <item.icon className={cn(
                            "h-5 w-5 mr-5 shrink-0 transition-all duration-500 group-hover/nav:scale-110",
                            pathname === item.href ? "text-white" : "text-primary/60 group-hover/nav:text-primary"
                          )} />
                          <span className="flex-1 tracking-widest">{item.label}</span>
                          {pathname === item.href && (
                            <div className="relative flex items-center justify-center">
                              <ChevronRight className="h-4 w-4 text-white/50 animate-in slide-in-from-left-2 duration-300" />
                              <div className="absolute -right-2 w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_10px_white] animate-pulse" />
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

          <SidebarFooter className="p-10 border-t border-white/5 bg-white/[0.01]">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  onClick={handleLogout} 
                  className="h-14 rounded-[18px] text-destructive/60 hover:bg-destructive/10 hover:text-destructive font-black text-[10px] uppercase tracking-[0.2em] transition-all duration-500 group/logout"
                >
                  <LogOut className="h-5 w-5 mr-5 transition-transform group-hover/logout:-translate-x-1" />
                  <span className="tracking-widest">Terminate Session</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
            
            <div className="mt-8 pt-8 flex items-center justify-between border-t border-white/5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-3 w-3 text-primary/40" />
                <span className="text-[8px] font-black text-muted-foreground/20 uppercase tracking-[0.2em]">End-to-End Encrypted</span>
              </div>
            </div>
          </SidebarFooter>
        </Sidebar>

        <SidebarInset className="flex flex-col bg-transparent relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none opacity-40" />
          
          <header className="flex h-24 items-center border-b border-white/5 px-12 bg-black/20 backdrop-blur-3xl sticky top-0 z-40">
            <div className="flex items-center gap-8">
              <SidebarTrigger className="hover:bg-white/5 text-muted-foreground hover:text-primary rounded-xl h-12 w-12 transition-all duration-500 shadow-2xl" />
              <div className="flex flex-col">
                <div className="text-[10px] font-black text-primary uppercase tracking-[0.4em] leading-none mb-1.5">Terminal Node</div>
                <div className="text-sm font-black text-white/40 tracking-tighter uppercase">
                  {navItems.find(item => item.href === pathname)?.label || "Mainframe"} // 0xCC
                </div>
              </div>
            </div>

            <div className="ml-auto flex items-center gap-10">
              <div className="hidden lg:flex items-center gap-4 px-6 py-2.5 rounded-2xl glass-morphism border-white/5">
                <Activity className="h-4 w-4 text-emerald-500 animate-pulse" />
                <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">Network Stability 100%</span>
              </div>
              
              <ThemeToggle />
              
              <div className="h-8 w-px bg-white/5" />
              
              <div className="flex items-center gap-6">
                <div className="flex flex-col items-end">
                  <span className="text-[9px] font-black text-primary uppercase tracking-widest leading-none mb-1">Authenticated</span>
                  <span className="text-sm font-black text-white tracking-tight">
                    {user.email?.split('@')[0]}
                  </span>
                </div>
                <div className="h-12 w-12 rounded-[18px] bg-gradient-to-br from-blue-600 to-cyan-500 p-[1.5px] shadow-[0_0_20px_rgba(37,99,235,0.3)]">
                  <div className="w-full h-full bg-[#02040a] rounded-[17px] flex items-center justify-center">
                    <Cpu className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto relative z-10 custom-scrollbar">
            <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000 h-full p-8 md:p-16">
              {children}
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
