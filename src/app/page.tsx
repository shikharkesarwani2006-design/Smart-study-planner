"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/firebase";
import { Button } from "@/components/ui/button";
import { BookOpen, BarChart3, BrainCircuit, ShieldCheck, Zap, Globe } from "lucide-react";
import Link from "next/link";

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
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="px-6 lg:px-12 h-20 flex items-center border-b border-border/50 bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <Link className="flex items-center group" href="/">
          <div className="p-2 bg-primary rounded-xl shadow-lg shadow-primary/20 group-hover:rotate-6 transition-transform">
            <BrainCircuit className="h-6 w-6 text-primary-foreground" />
          </div>
          <span className="ml-3 text-2xl font-black font-headline tracking-tighter">ExamSmart</span>
        </Link>
        <nav className="ml-auto flex items-center gap-4 sm:gap-8">
          <Link href="/login" className="text-sm font-black uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors">
            Login
          </Link>
          <Link href="/signup">
            <Button className="rounded-xl h-11 px-8 font-black shadow-lg shadow-primary/20">Get Started</Button>
          </Link>
        </nav>
      </header>
      
      <main className="flex-1">
        <section className="relative py-24 md:py-40 lg:py-56 overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-primary/10 rounded-[100%] blur-[120px] -z-10" />
          <div className="container mx-auto px-6 text-center space-y-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/5 border border-primary/10 text-primary font-black text-[10px] uppercase tracking-widest animate-in fade-in slide-in-from-top-4 duration-1000">
              <Zap className="h-3 w-3 fill-primary" />
              The Intelligence Layer for Students
            </div>
            <div className="space-y-6 max-w-5xl mx-auto">
              <h1 className="text-5xl md:text-8xl font-black font-headline tracking-tighter leading-[0.9] animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-100">
                Master Your Exams with <span className="text-primary italic">Precision.</span>
              </h1>
              <p className="mx-auto max-w-2xl text-muted-foreground text-lg md:text-2xl font-medium animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200 leading-relaxed">
                A deterministic framework for academic success. Real-time stress tracking, proportional workload allocation, and AI-driven strategic reflections.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300">
              <Link href="/signup">
                <Button size="lg" className="h-16 px-12 rounded-2xl text-xl font-black shadow-2xl shadow-primary/30 active:scale-95 transition-all">
                  Start Your Journey
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline" className="h-16 px-12 rounded-2xl text-xl font-black border-2 hover:bg-accent transition-all">
                  Access Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="py-24 md:py-32 bg-card/30 border-y border-border/50">
          <div className="container mx-auto px-6">
            <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-3">
              <FeatureCard 
                icon={<BookOpen className="h-8 w-8" />} 
                title="Subject Intelligence"
                desc="A unified system for tracking complex academic portfolios, topic mastery, and critical exam windows."
              />
              <FeatureCard 
                icon={<Zap className="h-8 w-8 text-secondary" />} 
                title="Proportional Load"
                desc="Formula-based daily task allocation that adapts to your deadline proximity and current backlog."
                secondary
              />
              <FeatureCard 
                icon={<BarChart3 className="h-8 w-8 text-primary" />} 
                title="Deep Analytics"
                desc="Visualize learning momentum and stress intensity through high-fidelity data visualization tools."
              />
            </div>
          </div>
        </section>

        <section className="py-24 md:py-40">
          <div className="container mx-auto px-6 text-center space-y-16">
            <div className="space-y-4">
              <h2 className="text-3xl md:text-5xl font-black font-headline tracking-tighter">Why over 5,000 scholars choose ExamSmart.</h2>
              <p className="text-muted-foreground text-lg font-medium max-w-2xl mx-auto">We don't just track tasks; we engineer successful outcomes through data-driven methodology.</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              <StatItem label="Active Students" value="5,000+" />
              <StatItem label="Study Plans" value="120k+" />
              <StatItem label="Success Rate" value="94%" />
              <StatItem label="Uptime" value="99.9%" />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/50 py-12 bg-card/20">
        <div className="container mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-3">
            <BrainCircuit className="h-6 w-6 text-primary opacity-50" />
            <span className="text-xl font-black tracking-tight text-muted-foreground/60">ExamSmart</span>
          </div>
          <div className="flex gap-10">
            <Link href="#" className="text-xs font-black uppercase tracking-widest text-muted-foreground/60 hover:text-primary transition-colors">Terms</Link>
            <Link href="#" className="text-xs font-black uppercase tracking-widest text-muted-foreground/60 hover:text-primary transition-colors">Privacy</Link>
            <Link href="#" className="text-xs font-black uppercase tracking-widest text-muted-foreground/60 hover:text-primary transition-colors">System Status</Link>
          </div>
          <p className="text-xs font-bold text-muted-foreground/40">© 2024 ExamSmart Global Operations.</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, desc, secondary }: any) {
  return (
    <div className="flex flex-col items-start space-y-6 p-10 rounded-[2rem] border-2 border-transparent bg-background/50 backdrop-blur-sm hover:border-primary/10 hover:shadow-2xl transition-all duration-500 group">
      <div className={cn(
        "p-4 rounded-2xl shadow-xl transition-transform group-hover:scale-110 duration-500",
        secondary ? "bg-secondary/10 text-secondary" : "bg-primary/10 text-primary"
      )}>
        {icon}
      </div>
      <h3 className="text-2xl font-black font-headline tracking-tight">{title}</h3>
      <p className="text-muted-foreground font-medium leading-relaxed">{desc}</p>
    </div>
  );
}

function StatItem({ label, value }: any) {
  return (
    <div className="space-y-1">
      <div className="text-3xl md:text-5xl font-black text-primary font-headline tracking-tighter">{value}</div>
      <div className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">{label}</div>
    </div>
  );
}