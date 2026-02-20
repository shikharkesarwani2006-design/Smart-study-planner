"use client";

import { useEffect, useRef } from "react";
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase, updateDocumentNonBlocking } from "@/firebase";
import { collection, doc, serverTimestamp } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { 
  Trophy, 
  Flame, 
  TrendingUp, 
  Zap, 
  Calendar,
  BookOpen,
  Target,
  Layers,
  Activity,
  ClipboardList,
  ChevronRight,
  Star,
  Sparkles,
  Cpu,
  Orbit,
  ArrowUpRight
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { calculateDaysLeft, calculateStress } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const streakUpdated = useRef(false);
  const backlogChecked = useRef(false);

  const subjectsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, "users", user.uid, "subjects");
  }, [firestore, user]);

  const statsDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, "users", user.uid, "stats", "main");
  }, [firestore, user]);

  const { data: subjects, isLoading: subjectsLoading } = useCollection(subjectsQuery);
  const { data: stats, isLoading: statsLoading } = useDoc(statsDocRef);

  useEffect(() => {
    if (!stats || !statsDocRef || streakUpdated.current) return;
    const checkStreak = async () => {
      const now = new Date();
      const lastActiveDate = stats.lastActive?.toDate ? stats.lastActive.toDate() : new Date(stats.lastActive || now);
      const lastActive = new Date(lastActiveDate);
      lastActive.setHours(0, 0, 0, 0);
      const today = new Date(now);
      today.setHours(0, 0, 0, 0);
      const diffInDays = Math.floor((today.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24));
      if (diffInDays === 1) {
        streakUpdated.current = true;
        updateDocumentNonBlocking(statsDocRef, { streak: (stats.streak || 0) + 1, lastActive: serverTimestamp() });
      } else if (diffInDays > 1) {
        streakUpdated.current = true;
        updateDocumentNonBlocking(statsDocRef, { streak: 1, lastActive: serverTimestamp() });
      } else if (diffInDays === 0 && !stats.lastActive) {
        streakUpdated.current = true;
        updateDocumentNonBlocking(statsDocRef, { lastActive: serverTimestamp() });
      }
    };
    checkStreak();
  }, [stats, statsDocRef]);

  useEffect(() => {
    if (!subjects || !user || !firestore || backlogChecked.current) return;
    const checkBacklogs = async () => {
      backlogChecked.current = true;
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      for (const subject of subjects) {
        if (!subject.last_update) continue;
        const lastUpdateDate = subject.last_update.toDate ? subject.last_update.toDate() : new Date(subject.last_update);
        const diffInDays = Math.floor((now.getTime() - lastUpdateDate.getTime()) / (1000 * 60 * 60 * 24));
        if (diffInDays > 1) {
          const missedDays = diffInDays - 1;
          const daysLeft = calculateDaysLeft(subject.exam_date);
          const remainingTopics = (subject.total_topics || 0) - (subject.completed_topics || 0);
          if (daysLeft > 0 && remainingTopics > 0) {
            const dailyTarget = remainingTopics / daysLeft;
            const addedBacklog = Math.round(dailyTarget * missedDays);
            if (addedBacklog > 0) {
              const subjectRef = doc(firestore, "users", user.uid, "subjects", subject.id);
              updateDocumentNonBlocking(subjectRef, { backlog_topics: (subject.backlog_topics || 0) + addedBacklog, last_update: serverTimestamp() });
            }
          }
        }
      }
    };
    checkBacklogs();
  }, [subjects, user, firestore]);

  if (subjectsLoading || statsLoading) return (
    <div className="space-y-12 animate-in fade-in duration-700 p-12">
      <div className="flex flex-col gap-6">
        <div className="h-6 w-32 bg-white/5 animate-pulse rounded-full" />
        <div className="h-16 w-80 bg-white/5 animate-pulse rounded-2xl" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-44 rounded-[24px] bg-white/5 animate-pulse" />
        ))}
      </div>
    </div>
  );

  const safeSubjects = subjects || [];
  const totalTopics = safeSubjects.reduce((acc, s) => acc + (s.total_topics || 0), 0);
  const completedTopics = safeSubjects.reduce((acc, s) => acc + (s.completed_topics || 0), 0);
  const overallProgress = totalTopics > 0 ? (completedTopics / totalTopics) * 100 : 0;
  const weakestSubject = [...safeSubjects].sort((a, b) => ((a.completed_topics / (a.total_topics || 1)) || 0) - ((b.completed_topics / (b.total_topics || 1)) || 0))[0];
  const highestStressSubject = [...safeSubjects].sort((a, b) => calculateStress(b) - calculateStress(a))[0];
  const closestExamSubject = [...safeSubjects].sort((a, b) => calculateDaysLeft(a.exam_date) - calculateDaysLeft(b.exam_date))[0];
  const totalRemainingTopics = safeSubjects.reduce((acc, s) => acc + ((s.total_topics || 0) - (s.completed_topics || 0) + (s.backlog_topics || 0)), 0);

  return (
    <div className="max-w-[1600px] mx-auto space-y-24 pb-40 px-4 md:px-10">
      {/* Premium Hero Section */}
      <section className="relative pt-12">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-primary/20 rounded-full blur-[160px] pointer-events-none animate-pulse" />
        <div className="absolute top-20 right-0 w-[400px] h-[400px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-16 relative z-10">
          <div className="space-y-8 max-w-4xl">
            <div className="flex items-center gap-4 animate-in slide-in-from-left-4 duration-700">
              <div className="h-px w-12 bg-primary/40" />
              <span className="text-[10px] font-black uppercase tracking-[0.6em] text-primary/80">Operational Intelligence</span>
            </div>
            
            <div className="space-y-4">
              <h1 className="text-6xl md:text-9xl font-black font-headline tracking-tighter text-white leading-[0.85] animate-in slide-in-from-bottom-8 duration-700 delay-100">
                Academic <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-600 italic">Command Center.</span>
              </h1>
              <p className="text-muted-foreground/60 text-xl md:text-2xl font-medium max-w-2xl leading-relaxed animate-in fade-in duration-1000 delay-300">
                Your neural study operations are active. Neural link synchronized at <span className="text-emerald-500 shadow-emerald-500/20 glow-primary">99.8% stability</span>.
              </p>
            </div>

            <div className="flex items-center gap-6 pt-4 animate-in zoom-in-95 duration-700 delay-500">
              <Button size="lg" className="rounded-2xl h-16 px-10 text-lg group bg-gradient-to-r from-blue-600 to-cyan-500 hover:scale-105 active:scale-95 transition-all shadow-[0_0_30px_rgba(37,99,235,0.4)]">
                Initialize Session
                <ChevronRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              {stats && (
                <div className="flex items-center gap-4 px-6 h-16 rounded-2xl glass-morphism border border-white/5">
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] font-black uppercase text-muted-foreground/40 tracking-widest">Streak</span>
                    <span className="text-xl font-black text-white">{stats.streak} Days</span>
                  </div>
                  <div className="p-2 bg-orange-500/10 rounded-lg text-orange-500 animate-float">
                    <Flame className="h-6 w-6 fill-orange-500/20" />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:w-[420px] animate-in slide-in-from-right-8 duration-1000 delay-200">
            {stats && (
              <Card className="p-10 rounded-[32px] border-primary/20 bg-black/40 backdrop-blur-3xl relative overflow-hidden group hover:border-primary/40 transition-all duration-500">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent opacity-50" />
                <div className="relative z-10 space-y-10">
                  <div className="flex items-center justify-between">
                    <div className="p-4 bg-primary/10 rounded-2xl text-primary glow-primary">
                      <Cpu className="h-8 w-8" />
                    </div>
                    <Badge variant="outline" className="px-4 py-1.5 border-primary/20 text-primary uppercase font-black tracking-widest text-[9px]">Rank Tier {stats.level}</Badge>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <div className="space-y-1">
                        <span className="text-[10px] font-black uppercase text-muted-foreground/40 tracking-[0.3em]">Mastery Sync</span>
                        <h3 className="text-3xl font-black text-white">Level {stats.level}</h3>
                      </div>
                      <span className="text-[11px] font-black text-primary uppercase tracking-widest">{Math.round(stats.xp || 0)} / 100 XP</span>
                    </div>
                    <div className="relative h-4 w-full bg-white/5 rounded-full overflow-hidden p-1 border border-white/5">
                      <div 
                        className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 rounded-full transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(14,165,233,0.5)]"
                        style={{ width: `${stats.xp || 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              </Card>
            )}
          </div>
        </div>
      </section>

      {/* Futuristic Stat Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <CommandStatCard 
          title="Overall Sync" 
          value={`${overallProgress.toFixed(1)}%`} 
          desc="System mastery nodes synchronized" 
          icon={<Orbit />} 
          variant="primary" 
          animateDelay="delay-[100ms]"
        />
        <CommandStatCard 
          title="Priority Directive" 
          value={weakestSubject?.name || "Ready"} 
          desc="Highest urgency learning node" 
          icon={<Target />} 
          variant="destructive" 
          animateDelay="delay-[200ms]"
        />
        <CommandStatCard 
          title="Neural Pressure" 
          value={highestStressSubject ? calculateStress(highestStressSubject).toFixed(1) : "0.0"} 
          desc="Deterministic stress intensity" 
          icon={<Zap />} 
          variant="warning" 
          animateDelay="delay-[300ms]"
        />
        <CommandStatCard 
          title="Time Horizon" 
          value={closestExamSubject ? `${calculateDaysLeft(closestExamSubject.exam_date)}d` : "None"} 
          desc="Proximal deadline proximity" 
          icon={<Calendar />} 
          variant="secondary" 
          animateDelay="delay-[400ms]"
        />
        <CommandStatCard 
          title="Core Modules" 
          value={safeSubjects.length.toString()} 
          desc="Active academic data strings" 
          icon={<ClipboardList />} 
          variant="default" 
          animateDelay="delay-[500ms]"
        />
        <CommandStatCard 
          title="Workload Depth" 
          value={totalRemainingTopics.toString()} 
          desc="Total outstanding topic bits" 
          icon={<Layers />} 
          variant="default" 
          animateDelay="delay-[600ms]"
        />
      </div>

      {/* Advanced Control Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <Card className="lg:col-span-2 overflow-hidden relative group border-white/5 bg-white/[0.02]">
          <div className="absolute -right-20 -bottom-20 p-8 opacity-[0.03] group-hover:scale-125 group-hover:rotate-12 transition-all duration-1000">
            <Sparkles className="h-96 w-96 text-primary" />
          </div>
          <CardHeader className="p-12 pb-0">
            <div className="flex items-center gap-4 mb-2">
              <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              <CardTitle className="text-4xl font-black">Strategic Operations</CardTitle>
            </div>
            <CardDescription className="text-lg">Initialize sub-systems for academic optimization</CardDescription>
          </CardHeader>
          <CardContent className="p-12 grid grid-cols-1 sm:grid-cols-2 gap-8 pt-10">
            <OperationButton href="/update-progress" icon={<Star />} label="Log Progress" color="primary" />
            <OperationButton href="/daily-plan" icon={<Calendar />} label="Mission Log" color="cyan" />
            <OperationButton href="/stress-meter" icon={<Zap />} label="Stress Pulse" color="orange" />
            <OperationButton href="/analytics" icon={<TrendingUp />} label="Neural Intelligence" color="destructive" />
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-white/5 bg-white/[0.02] flex flex-col">
          <CardHeader className="p-12 pb-0">
            <div className="flex items-center justify-between mb-2">
              <CardTitle className="text-3xl font-black">Roadmap Status</CardTitle>
              <Orbit className="h-8 w-8 text-primary/40 animate-spin-slow" />
            </div>
            <CardDescription className="text-lg">Module mastery tracking</CardDescription>
          </CardHeader>
          <CardContent className="p-12 space-y-10 pt-10 flex-1">
            {safeSubjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-8 opacity-40">
                <BookOpen className="h-16 w-16" />
                <p className="font-bold uppercase tracking-widest text-[10px]">No Modules Detected</p>
                <Button asChild variant="outline" className="h-14 px-8 border-dashed rounded-2xl">
                  <Link href="/subjects/add">Initialize Module</Link>
                </Button>
              </div>
            ) : (
              safeSubjects.slice(0, 4).map(subject => {
                const progress = (subject.completed_topics / subject.total_topics) * 100 || 0;
                return (
                  <div key={subject.id} className="space-y-4 group/item cursor-default">
                    <div className="flex justify-between items-center">
                      <span className="font-black text-white group-hover/item:text-primary transition-colors text-lg">{subject.name}</span>
                      <span className="text-[10px] font-black text-primary bg-primary/10 px-3 py-1.5 rounded-xl border border-primary/20">{Math.round(progress)}%</span>
                    </div>
                    <div className="relative h-2.5 w-full bg-white/5 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-1000 ease-out"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
          <div className="p-8 pt-0">
            <Button asChild variant="ghost" className="w-full h-16 rounded-[24px] text-[10px] font-black uppercase tracking-[0.3em] group hover:bg-white/5 border border-transparent hover:border-white/5">
              <Link href="/progress">
                View All Nodes <ChevronRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

function CommandStatCard({ title, value, desc, icon, variant, animateDelay }: any) {
  const variants: any = {
    primary: "border-primary/20 hover:border-primary/50 text-primary bg-primary/5",
    destructive: "border-destructive/20 hover:border-destructive/50 text-destructive bg-destructive/5",
    warning: "border-orange-500/20 hover:border-orange-500/50 text-orange-500 bg-orange-500/5",
    secondary: "border-cyan-500/20 hover:border-cyan-500/50 text-cyan-500 bg-cyan-500/5",
    default: "border-white/10 hover:border-white/20 text-white bg-white/5"
  };

  return (
    <Card className={cn(
      "group relative p-10 rounded-[32px] transition-all duration-500 hover:-translate-y-2 animate-in fade-in slide-in-from-bottom-8 overflow-hidden",
      variants[variant || 'default'],
      animateDelay
    )}>
      <div className="absolute top-0 right-0 p-10 opacity-5 group-hover:scale-110 group-hover:rotate-12 transition-all duration-700">
        {icon}
      </div>
      <div className="relative z-10 flex flex-col h-full justify-between gap-10">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase tracking-[0.4em] opacity-40">{title}</span>
          <div className="p-2.5 rounded-xl bg-black/40 border border-white/5 shadow-2xl transition-all group-hover:scale-110">
            {icon}
          </div>
        </div>
        <div className="space-y-2">
          <div className="text-4xl md:text-5xl font-black tracking-tighter text-white group-hover:text-primary transition-colors truncate">
            {value}
          </div>
          <p className="text-[10px] font-black uppercase tracking-widest opacity-30 group-hover:opacity-60 transition-opacity">
            {desc}
          </p>
        </div>
      </div>
    </Card>
  );
}

function OperationButton({ href, icon, label, color }: any) {
  const colors: any = {
    primary: "hover:bg-blue-600/20 hover:border-blue-500/50 text-blue-500 shadow-blue-500/10",
    cyan: "hover:bg-cyan-600/20 hover:border-cyan-500/50 text-cyan-500 shadow-cyan-500/10",
    orange: "hover:bg-orange-600/20 hover:border-orange-500/50 text-orange-500 shadow-orange-500/10",
    destructive: "hover:bg-destructive/20 hover:border-destructive/50 text-destructive shadow-destructive/10"
  };

  return (
    <Button 
      variant="outline" 
      className={cn(
        "h-40 rounded-[32px] border-white/5 bg-black/40 backdrop-blur-3xl transition-all duration-500 flex flex-col items-center justify-center gap-6 group hover:scale-[1.02]",
        colors[color]
      )} 
      asChild
    >
      <Link href={href}>
        <div className="p-5 bg-white/5 rounded-[20px] transition-all duration-500 group-hover:scale-110 group-hover:rotate-6 group-hover:shadow-[0_0_30px_rgba(255,255,255,0.05)]">
          {icon}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-black text-[11px] uppercase tracking-[0.4em] text-white/40 group-hover:text-white transition-colors">{label}</span>
          <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
        </div>
      </Link>
    </Button>
  );
}
