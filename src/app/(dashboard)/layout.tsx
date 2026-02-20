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
  Activity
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
          Booting Neural Link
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
        <Sidebar className="border-r border-white/5 bg-black/60 backdrop-blur-3xl">
          <SidebarHeader className="p-8">
            <Link href="/dashboard" className="flex items-center gap-4 group px-2">
              <div className="p-2.5 bg-gradient-to-br from-blue-600 to-cyan-500 rounded-xl shadow-[0_0_20px_rgba(37,99,235,0.4)] group-hover:rotate-6 transition-all duration-300">
                <BrainCircuit className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-black text-white font-headline tracking-tighter">ExamSmart</span>
            </Link>
          </SidebarHeader>
          <SidebarContent className="px-5">
            <SidebarGroup>
              <SidebarGroupLabel className="px-4 mb-6 text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground/30">Operations</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-2.5">
                  {navItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton 
                        asChild 
                        isActive={pathname === item.href}
                        className={cn(
                          "h-12 rounded-[14px] px-5 transition-all duration-300 font-bold",
                          pathname === item.href 
                            ? "bg-primary text-white shadow-[0_0_15px_rgba(14,165,233,0.3)] hover:bg-primary hover:text-white" 
                            : "hover:bg-white/5 text-muted-foreground hover:text-white"
                        )}
                      >
                        <Link href={item.href} className="flex items-center w-full">
                          <item.icon className={cn("h-4.5 w-4.5 mr-4 shrink-0 transition-colors", pathname === item.href ? "text-white" : "text-primary")} />
                          <span className="flex-1 tracking-tight">{item.label}</span>
                          {pathname === item.href && <ChevronRight className="h-3.5 w-3.5 opacity-50" />}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="p-8 border-t border-white/5">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  onClick={handleLogout} 
                  className="h-12 rounded-[14px] text-destructive hover:bg-destructive/10 hover:text-destructive font-black transition-all duration-300"
                >
                  <LogOut className="h-4.5 w-4.5 mr-4" />
                  <span className="tracking-tight">Terminate Session</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="flex flex-col bg-transparent">
          <header className="flex h-16 items-center border-b border-white/5 px-8 bg-black/20 backdrop-blur-3xl sticky top-0 z-40">
            <SidebarTrigger className="hover:bg-white/5 text-muted-foreground rounded-lg h-10 w-10 transition-colors" />
            <div className="ml-8 font-black text-[10px] hidden sm:block text-primary uppercase tracking-[0.3em]">
              Node // {navItems.find(item => item.href === pathname)?.label || "Mainframe"}
            </div>
            <div className="ml-auto flex items-center gap-6">
              <ThemeToggle />
              <div className="h-6 w-px bg-white/5 mx-2 hidden md:block" />
              <div className="flex flex-col items-end hidden md:flex">
                <div className="flex items-center gap-2 mb-0.5">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] font-black text-emerald-500/80 uppercase tracking-widest leading-none">Online</span>
                </div>
                <span className="text-sm font-black text-white tracking-tight">
                  {user.email?.split('@')[0]}
                </span>
              </div>
            </div>
          </header>
          <main className="flex-1 overflow-y-auto">
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-700 h-full p-6 md:p-12">
              {children}
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
