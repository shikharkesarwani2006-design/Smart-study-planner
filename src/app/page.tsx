"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/firebase";
import { Button } from "@/components/ui/button";
import { 
  BookOpen, 
  BarChart3, 
  BrainCircuit, 
  Zap, 
  Sparkles, 
  ChevronRight,
  Target,
  Activity,
  ShieldCheck,
  Cpu
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function LandingPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push("/dashboard");
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <BrainCircuit className="h-12 w-12 text-primary animate-pulse" />
    </div>
  );

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground selection:bg-primary/30 page-transition">
      {/* Neural Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/10 rounded-full blur-[160px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-cyan-600/10 rounded-full blur-[160px] animate-pulse delay-1000" />
      </div>

      <header className="px-8 lg:px-16 h-24 flex items-center border-b border-white/5 bg-black/40 backdrop-blur-2xl sticky top-0 z-50">
        <Link className="flex items-center group" href="/">
          <div className="p-3 bg-gradient-to-br from-blue-600 to-cyan-500 rounded-2xl shadow-[0_0_20px_rgba(37,99,235,0.4)] group-hover:rotate-6 transition-all">
            <BrainCircuit className="h-6 w-6 text-white" />
          </div>
          <div className="ml-4 flex flex-col">
            <span className="text-2xl font-black font-headline tracking-tighter text-white leading-none">ExamSmart</span>
            <span className="text-[8px] font-black text-primary/60 uppercase tracking-[0.5em] mt-1">Intelligence Layer</span>
          </div>
        </Link>
        <nav className="ml-auto flex items-center gap-10">
          <Link href="/login" className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 hover:text-primary transition-colors">
            Access Node
          </Link>
          <Link href="/signup">
            <Button size="sm" className="h-11 px-8 rounded-xl shadow-[0_0_20px_rgba(14,165,233,0.3)]">
              Get Started
            </Button>
          </Link>
        </nav>
      </header>
      
      <main className="flex-1 relative z-10">
        {/* Hero Section */}
        <section className="relative py-32 md:py-48 lg:py-64 text-center overflow-hidden">
          <div className="container mx-auto px-6 space-y-16">
            <div className="inline-flex items-center gap-3 px-6 py-2 rounded-full glass-morphism border border-white/10 text-primary font-black text-[10px] uppercase tracking-[0.4em] animate-in fade-in slide-in-from-top-4 duration-1000">
              <Sparkles className="h-3.5 w-3.5 fill-primary" />
              Autonomous Study Infrastructure Active
            </div>
            
            <div className="space-y-10 max-w-6xl mx-auto">
              <h1 className="text-6xl md:text-9xl font-black font-headline tracking-tighter leading-[0.85] text-white animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-100">
                Master Your Exams <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-500 italic opacity-90">With AI.</span>
              </h1>
              <p className="mx-auto max-w-3xl text-muted-foreground/60 text-xl md:text-3xl font-medium animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200 leading-relaxed">
                Smart planning, stress tracking, and intelligent study optimization. Engineered for the modern scholar.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-8 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300 pt-12">
              <Button size="lg" className="h-18 px-14 text-lg font-black group shadow-[0_30px_60px_-15px_rgba(14,165,233,0.4)]" asChild>
                <Link href="/signup">
                  Initialize Profile
                  <ChevronRight className="ml-3 h-6 w-6 group-hover:translate-x-2 transition-transform" />
                </Link>
              </Button>
              <Button variant="outline" size="lg" className="h-18 px-14 text-lg font-black border-white/10 bg-white/[0.02] hover:bg-white/5" asChild>
                <Link href="/login">
                  Enter Command Center
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Feature Highlights */}
        <section className="py-32 md:py-48 bg-white/[0.01] border-y border-white/5 backdrop-blur-3xl">
          <div className="container mx-auto px-6">
            <div className="flex flex-col items-center text-center mb-24 space-y-4">
              <Badge variant="outline" className="px-5 py-1.5 border-primary/20 bg-primary/5 text-primary text-[10px] font-black uppercase tracking-[0.6em] rounded-full">
                Intelligence Core
              </Badge>
              <h2 className="text-4xl md:text-6xl font-black font-headline text-white tracking-tighter">Operational Modules</h2>
            </div>
            
            <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-3 max-w-7xl mx-auto">
              <FeatureCard 
                icon={<Cpu className="h-10 w-10" />} 
                title="Smart Task Generator"
                desc="Autonomous daily workload allocation derived from structural complexity and exam proximity telemetry."
                accent="blue"
              />
              <FeatureCard 
                icon={<Zap className="h-10 w-10" />} 
                title="Stress Monitoring"
                desc="Deterministic pressure analysis based on topic volume, difficulty indexing, and real-time backlog data."
                accent="cyan"
              />
              <FeatureCard 
                icon={<BrainCircuit className="h-10 w-10" />} 
                title="AI Weekly Reflection"
                desc="Context-aware neural review that identifies progress gaps and synthesizes strategic improvements."
                accent="blue"
              />
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="py-48 md:py-64 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/5 to-transparent" />
          <div className="container mx-auto px-6 relative z-10 text-center space-y-16">
            <div className="space-y-6">
              <h2 className="text-5xl md:text-8xl font-black font-headline tracking-tighter text-white">
                Take Control of Your <br />
                Academic Success <span className="text-primary italic">Today.</span>
              </h2>
              <p className="text-muted-foreground/40 text-xl md:text-2xl font-medium max-w-3xl mx-auto uppercase tracking-widest text-[11px]">
                Eliminate uncertainty. Maximize retention. Scale your results.
              </p>
            </div>
            
            <Button size="lg" className="h-20 px-20 text-2xl font-black rounded-[32px] group shadow-[0_40px_80px_-20px_rgba(14,165,233,0.5)] hover:scale-105 transition-all" asChild>
              <Link href="/signup">
                Start Free Session
                <ChevronRight className="ml-4 h-8 w-8 group-hover:translate-x-2 transition-transform" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-white/5 py-24 bg-black/60 backdrop-blur-3xl">
        <div className="container mx-auto px-10 flex flex-col md:flex-row items-center justify-between gap-16">
          <div className="flex items-center gap-5">
            <div className="p-3 bg-white/5 rounded-2xl">
              <BrainCircuit className="h-6 w-6 text-primary opacity-60" />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-black tracking-tighter text-white opacity-40">ExamSmart</span>
              <span className="text-[8px] font-black text-white/20 uppercase tracking-[0.4em]">Autonomous Academic Layer</span>
            </div>
          </div>
          
          <div className="flex gap-16">
            <FooterLink href="#" label="Protocol" />
            <FooterLink href="#" label="Security" />
            <FooterLink href="#" label="Network" />
          </div>
          
          <p className="text-[9px] font-black text-white/10 uppercase tracking-[0.5em]">
            © 2025 NEURAL OPERATIONS DEPT. ALL RIGHTS RESERVED.
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, desc, accent }: any) {
  return (
    <div className="flex flex-col items-start space-y-10 p-14 rounded-[48px] glass-morphism hover-lift group border-white/5 bg-white/[0.01]">
      <div className={cn(
        "p-6 rounded-3xl shadow-2xl transition-all duration-700 group-hover:scale-110 group-hover:rotate-6",
        accent === 'cyan' ? "bg-cyan-500/10 text-cyan-400 shadow-cyan-500/20" : "bg-blue-600/10 text-blue-500 shadow-blue-600/20"
      )}>
        {icon}
      </div>
      <div className="space-y-6">
        <h3 className="text-3xl font-black font-headline tracking-tighter text-white group-hover:text-primary transition-colors">{title}</h3>
        <p className="text-muted-foreground/60 text-lg font-medium leading-relaxed">{desc}</p>
      </div>
      <div className="pt-4">
        <div className="h-px w-12 bg-white/10 group-hover:w-full transition-all duration-700" />
      </div>
    </div>
  );
}

function FooterLink({ href, label }: { href: string; label: string }) {
  return (
    <Link 
      href={href} 
      className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 hover:text-primary transition-all hover:tracking-[0.5em]"
    >
      {label}
    </Link>
  );
}

function Badge({ children, variant, className }: any) {
  return (
    <div className={cn(
      "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border",
      variant === 'outline' ? "border-primary/20 bg-primary/5 text-primary" : "bg-primary text-primary-foreground",
      className
    )}>
      {children}
    </div>
  );
}