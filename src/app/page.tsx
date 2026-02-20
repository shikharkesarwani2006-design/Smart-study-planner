"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/firebase";
import { Button } from "@/components/ui/button";
import { BookOpen, BarChart3, BrainCircuit, Zap, Globe, Sparkles, ChevronRight } from "lucide-react";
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
    <div className="min-h-screen flex items-center justify-center bg-[#02040a]">
      <BrainCircuit className="h-12 w-12 text-primary animate-pulse" />
    </div>
  );

  return (
    <div className="flex flex-col min-h-screen bg-[#02040a] text-foreground selection:bg-primary/30">
      {/* Dynamic Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-cyan-600/10 rounded-full blur-[120px] animate-pulse delay-1000" />
      </div>

      <header className="px-6 lg:px-12 h-20 flex items-center border-b border-white/5 bg-black/40 backdrop-blur-xl sticky top-0 z-50">
        <Link className="flex items-center group" href="/">
          <div className="p-2.5 bg-gradient-to-br from-blue-600 to-cyan-500 rounded-xl shadow-[0_0_20px_rgba(37,99,235,0.4)] group-hover:rotate-6 transition-transform">
            <BrainCircuit className="h-6 w-6 text-white" />
          </div>
          <span className="ml-3 text-2xl font-black font-headline tracking-tighter text-white">ExamSmart</span>
        </Link>
        <nav className="ml-auto flex items-center gap-6 sm:gap-10">
          <Link href="/login" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground hover:text-primary transition-colors">
            Login
          </Link>
          <Link href="/signup">
            <Button size="sm" className="shadow-[0_0_15px_rgba(14,165,233,0.3)]">Get Started</Button>
          </Link>
        </nav>
      </header>
      
      <main className="flex-1 relative">
        <section className="relative py-24 md:py-40 lg:py-56 text-center">
          <div className="container mx-auto px-6 space-y-12">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass-morphism border border-white/10 text-primary font-black text-[10px] uppercase tracking-[0.3em] animate-in fade-in slide-in-from-top-4 duration-1000">
              <Sparkles className="h-3 w-3 fill-primary" />
              Intelligence Layer Activated
            </div>
            
            <div className="space-y-8 max-w-5xl mx-auto">
              <h1 className="text-6xl md:text-9xl font-black font-headline tracking-tighter leading-[0.85] text-white animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-100">
                Architect Your <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-500 italic">Academic Future.</span>
              </h1>
              <p className="mx-auto max-w-2xl text-muted-foreground/80 text-lg md:text-2xl font-medium animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200 leading-relaxed">
                Deterministic preparation for the modern scholar. Context-aware AI mentoring, real-time stress analytics, and neural study operations.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300 pt-8">
              <Link href="/signup">
                <Button size="lg" className="h-16 px-12 text-lg group">
                  Initialize Profile
                  <ChevronRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="lg" className="h-16 px-12 text-lg border-white/10 text-white hover:bg-white/5">
                  Access Node
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="py-24 md:py-40 bg-white/[0.01] border-y border-white/5 backdrop-blur-3xl">
          <div className="container mx-auto px-6">
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              <FeatureCard 
                icon={<BookOpen className="h-8 w-8" />} 
                title="Subject Intelligence"
                desc="Unified tracking for complex portfolios, topic mastery nodes, and critical exam windows."
              />
              <FeatureCard 
                icon={<Zap className="h-8 w-8 text-cyan-400" />} 
                title="Proportional Load"
                desc="Algorithm-driven task allocation that adapts to deadline proximity and current backlog data."
                accent="cyan"
              />
              <FeatureCard 
                icon={<BarChart3 className="h-8 w-8 text-blue-400" />} 
                title="Neural Analytics"
                desc="Visualize learning velocity and stress intensity through high-fidelity data synthesis."
                accent="blue"
              />
            </div>
          </div>
        </section>

        <section className="py-24 md:py-48 text-center">
          <div className="container mx-auto px-6 space-y-20">
            <div className="space-y-4">
              <h2 className="text-4xl md:text-6xl font-black font-headline tracking-tighter text-white">System Velocity.</h2>
              <p className="text-muted-foreground/60 text-lg font-medium max-w-xl mx-auto uppercase tracking-widest text-[11px]">Engineered outcomes through data-driven methodology</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-12">
              <StatItem label="Global Scholars" value="10k+" />
              <StatItem label="Daily Syncs" value="250k+" />
              <StatItem label="Success Index" value="98%" />
              <StatItem label="Uptime" value="100%" />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/5 py-20 bg-black/60 backdrop-blur-3xl">
        <div className="container mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-12">
          <div className="flex items-center gap-4">
            <BrainCircuit className="h-8 w-8 text-primary opacity-50" />
            <span className="text-2xl font-black tracking-tighter text-white opacity-40">ExamSmart</span>
          </div>
          <div className="flex gap-12">
            <Link href="#" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/40 hover:text-primary transition-colors">Protocol</Link>
            <Link href="#" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/40 hover:text-primary transition-colors">Security</Link>
            <Link href="#" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/40 hover:text-primary transition-colors">Latency</Link>
          </div>
          <p className="text-[10px] font-black text-muted-foreground/20 uppercase tracking-[0.3em]">© 2025 NEURAL OPERATIONS DEPT.</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, desc, accent }: any) {
  return (
    <div className="flex flex-col items-start space-y-8 p-12 rounded-[24px] glass-morphism hover:bg-white/[0.05] hover:scale-[1.02] transition-all duration-500 group">
      <div className={cn(
        "p-4 rounded-2xl shadow-xl transition-transform group-hover:scale-110 group-hover:rotate-3 duration-500",
        accent === 'cyan' ? "bg-cyan-500/10 text-cyan-400" : "bg-blue-600/10 text-blue-500"
      )}>
        {icon}
      </div>
      <div className="space-y-4">
        <h3 className="text-2xl font-black font-headline tracking-tighter text-white">{title}</h3>
        <p className="text-muted-foreground/70 font-medium leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

function StatItem({ label, value }: any) {
  return (
    <div className="space-y-3">
      <div className="text-4xl md:text-6xl font-black text-white font-headline tracking-tighter">{value}</div>
      <div className="text-[10px] font-black uppercase tracking-[0.4em] text-primary/60">{label}</div>
    </div>
  );
}
