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
    <div className="space-y-12 page-transition p-12">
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
    <div className="max-w-[1600px] mx-auto space-y-28 pb-40">
      <section className="relative">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-primary/20 rounded-full blur-[160px] pointer-events-none animate-pulse" />
        <div className="absolute top-20 right-0 w-[400px] h-[400px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-20 relative z-10">
          <div className="space-y-10 max-w-4xl">
            <div className="flex items-center gap-5 animate-in slide-in-from-left-4 duration-500">
              <div className="h-px w-16 bg-primary/40" />
              <span className="text-[11px] font-black uppercase tracking-[0.7em] text-primary">Intelligence Command</span>
            </div>
            
            <div className="space-y-6">
              <h1 className="text-7xl md:text-9xl font-black font-headline tracking-tighter text-white leading-[0.85] animate-in slide-in-from-bottom-8 duration-500">
                Command <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-600 italic">Interface.</span>
              </h1>
              <p className="max-w-2xl text-muted-foreground/80 text-xl md:text-3xl font-medium animate-in fade-in duration-700 leading-relaxed">
                Academic operations are synchronized. Neural link is performing at <span className="text-emerald-500 shadow-emerald-500/20">Optimal Efficiency</span>.
              </p>
            </div>

            <div className="flex items-center gap-8 pt-4 animate-in zoom-in-95 duration-500">
              <Button size="lg" className="rounded-2xl h-18 px-12 text-xl group bg-gradient-to-r from-blue-600 to-cyan-500 hover:scale-105 transition-all shadow-2xl">
                Begin Session
                <ChevronRight className="ml-3 h-6 w-6 group-hover:translate-x-1 transition-transform" />
              </Button>
              {stats && (
                <div className="flex items-center gap-5 px-8 h-18 rounded-2xl glass-morphism border border-white/10 bg-white/[0.01]">
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] font-black uppercase text-muted-foreground/30 tracking-[0.4em]">Active Streak</span>
                    <span className="text-2xl font-black text-white">{stats.streak} Days</span>
                  </div>
                  <div className="p-2.5 bg-orange-500/10 rounded-xl text-orange-500 animate-float">
                    <Flame className="h-7 w-7 fill-orange-500/20" />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:w-[440px] animate-in slide-in-from-right-8 duration-700">
            {stats && (
              <Card className="p-12 rounded-[40px] border-primary/20 bg-black/40 backdrop-blur-3xl relative overflow-hidden group hover:border-primary/40 transition-all duration-500">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent opacity-50" />
                <div className="relative z-10 space-y-12">
                  <div className="flex items-center justify-between">
                    <div className="p-5 bg-primary/10 rounded-2xl text-primary glow-primary">
                      <Cpu className="h-9 w-9" />
                    </div>
                    <Badge variant="outline" className="px-5 py-2 border-primary/20 text-primary uppercase font-black tracking-[0.3em] text-[10px]">Rank Tier {stats.level}</Badge>
                  </div>
                  <div className="space-y-5">
                    <div className="flex justify-between items-end">
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-black uppercase text-muted-foreground/40 tracking-[0.4em]">Mastery Elevation</span>
                        <h3 className="text-4xl font-black text-white">Level {stats.level}</h3>
                      </div>
                      <span className="text-[12px] font-black text-primary uppercase tracking-[0.2em]">{Math.round(stats.xp || 0)} / 100 XP</span>
                    </div>
                    <Progress value={stats.xp || 0} className="h-5 bg-white/5 border border-white/5" indicatorClassName="bg-gradient-to-r from-blue-600 to-cyan-400 shadow-2xl" />
                  </div>
                </div>
              </Card>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
        <CommandStatCard title="Overall Sync" value={`${overallProgress.toFixed(1)}%`} desc="Total module resolution across all operational strings." icon={<Orbit />} variant="primary" />
        <CommandStatCard title="Priority Node" value={weakestSubject?.name || "Active"} desc="Highest priority learning node based on mastery deficiency." icon={<Target />} variant="destructive" />
        <CommandStatCard title="Pressure Intensity" value={highestStressSubject ? calculateStress(highestStressSubject).toFixed(1) : "0.0"} desc="Deterministic stress score derived from topic volume and time." icon={<Zap />} variant="warning" />
        <CommandStatCard title="Horizon Window" value={closestExamSubject ? `${calculateDaysLeft(closestExamSubject.exam_date)}d` : "None"} desc="Proximal deadline proximity across all registered modules." icon={<Calendar />} variant="secondary" />
        <CommandStatCard title="Core Modules" value={safeSubjects.length.toString()} desc="Number of active academic strings currently under monitoring." icon={<ClipboardList />} variant="default" />
        <CommandStatCard title="Workload Depth" value={totalRemainingTopics.toString()} desc="Total outstanding topic bits across the operational mainframe." icon={<Layers />} variant="default" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <Card className="lg:col-span-2 overflow-hidden relative group border-white/5 bg-white/[0.02] hover-lift rounded-[48px]">
          <div className="absolute -right-20 -bottom-20 p-8 opacity-[0.03] group-hover:scale-125 transition-all duration-1000">
            <Sparkles className="h-[500px] w-[500px] text-primary" />
          </div>
          <CardHeader className="p-16 pb-0">
            <div className="flex items-center gap-5 mb-3">
              <div className="h-2.5 w-2.5 rounded-full bg-primary animate-pulse" />
              <CardTitle className="text-5xl font-black tracking-tighter">Mission Sub-Systems</CardTitle>
            </div>
            <CardDescription className="text-xl font-medium text-muted-foreground/60">Initialize specialized operational layers to optimize preparation velocity.</CardDescription>
          </CardHeader>
          <CardContent className="p-16 grid grid-cols-1 sm:grid-cols-2 gap-10 pt-12">
            <OperationButton href="/update-progress" icon={<Star />} label="Log Milestones" color="primary" />
            <OperationButton href="/daily-plan" icon={<Calendar />} label="Agenda Feed" color="cyan" />
            <OperationButton href="/stress-meter" icon={<Zap />} label="Neural Pressure" color="orange" />
            <OperationButton href="/analytics" icon={<TrendingUp />} label="Data Intelligence" color="destructive" />
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-white/5 bg-white/[0.02] flex flex-col hover-lift rounded-[48px]">
          <CardHeader className="p-16 pb-0">
            <div className="flex items-center justify-between mb-3">
              <CardTitle className="text-4xl font-black tracking-tighter">String Registry</CardTitle>
              <Orbit className="h-10 w-10 text-primary/30 animate-spin-slow" />
            </div>
            <CardDescription className="text-lg font-medium text-muted-foreground/60">Live module mastery telemetry.</CardDescription>
          </CardHeader>
          <CardContent className="p-16 space-y-12 pt-12 flex-1">
            {safeSubjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-10 opacity-30">
                <BookOpen className="h-20 w-20" />
                <p className="font-black uppercase tracking-[0.5em] text-[10px]">No Strings Detected</p>
                <Button asChild variant="outline" className="h-16 px-10 border-dashed rounded-3xl border-white/10 hover:bg-white/5">
                  <Link href="/subjects/add">Initialize Module</Link>
                </Button>
              </div>
            ) : (
              safeSubjects.slice(0, 5).map(subject => {
                const progress = (subject.completed_topics / subject.total_topics) * 100 || 0;
                return (
                  <div key={subject.id} className="space-y-5 group/item cursor-default">
                    <div className="flex justify-between items-center">
                      <span className="font-black text-white group-hover/item:text-primary transition-colors text-xl tracking-tight">{subject.name}</span>
                      <span className="text-[11px] font-black text-primary bg-primary/10 px-4 py-2 rounded-2xl border border-primary/20">{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-3 bg-white/5 border-none" indicatorClassName="bg-gradient-to-r from-blue-600 to-cyan-400" />
                  </div>
                );
              })
            )}
          </CardContent>
          <div className="p-12 pt-0">
            <Button asChild variant="ghost" className="w-full h-18 rounded-[32px] text-[11px] font-black uppercase tracking-[0.5em] group hover:bg-white/5 border border-white/5">
              <Link href="/progress" className="flex items-center justify-center">
                Access All Nodes <ChevronRight className="ml-3 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

function CommandStatCard({ title, value, desc, icon, variant }: any) {
  const variants: any = {
    primary: "border-primary/20 hover:border-primary/50 text-primary bg-primary/5 shadow-primary/5",
    destructive: "border-destructive/20 hover:border-destructive/50 text-destructive bg-destructive/5 shadow-destructive/5",
    warning: "border-orange-500/20 hover:border-orange-500/50 text-orange-500 bg-orange-500/5 shadow-orange-500/5",
    secondary: "border-cyan-500/20 hover:border-cyan-500/50 text-cyan-500 bg-cyan-500/5 shadow-cyan-500/5",
    default: "border-white/10 hover:border-white/20 text-white bg-white/5 shadow-white/5"
  };

  return (
    <Card className={cn(
      "group relative p-12 rounded-[48px] transition-all duration-500 hover:-translate-y-3 overflow-hidden shadow-2xl",
      variants[variant || 'default']
    )}>
      <div className="absolute top-0 right-0 p-12 opacity-5 group-hover:scale-125 group-hover:rotate-12 transition-all duration-700">
        {icon}
      </div>
      <div className="relative z-10 flex flex-col h-full justify-between gap-12">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-[0.6em] opacity-40">{title}</span>
          <div className="p-3.5 rounded-2xl bg-black/60 border border-white/10 shadow-3xl transition-all group-hover:scale-110 group-hover:rotate-3">
            {icon}
          </div>
        </div>
        <div className="space-y-4">
          <div className="text-5xl md:text-6xl font-black tracking-tighter text-white group-hover:text-primary transition-colors truncate">
            {value}
          </div>
          <p className="text-[11px] font-black uppercase tracking-[0.3em] opacity-20 group-hover:opacity-50 transition-opacity leading-relaxed max-w-[80%]">
            {desc}
          </p>
        </div>
      </div>
    </Card>
  );
}

function OperationButton({ href, icon, label, color }: any) {
  const colors: any = {
    primary: "hover:bg-blue-600/10 hover:border-blue-500/40 text-blue-500",
    cyan: "hover:bg-cyan-600/10 hover:border-cyan-500/40 text-cyan-500",
    orange: "hover:bg-orange-600/10 hover:border-orange-500/40 text-orange-500",
    destructive: "hover:bg-destructive/10 hover:border-destructive/40 text-destructive"
  };

  return (
    <Button 
      variant="outline" 
      className={cn(
        "h-48 rounded-[40px] border-white/5 bg-black/40 backdrop-blur-3xl transition-all duration-500 flex flex-col items-center justify-center gap-8 group hover:scale-[1.03] shadow-2xl",
        colors[color]
      )} 
      asChild
    >
      <Link href={href}>
        <div className="p-6 bg-white/5 rounded-[24px] transition-all duration-500 group-hover:scale-110 group-hover:rotate-6 group-hover:bg-white/10">
          {icon}
        </div>
        <div className="flex items-center gap-3">
          <span className="font-black text-[12px] uppercase tracking-[0.5em] text-white/40 group-hover:text-white transition-colors">{label}</span>
          <ArrowUpRight className="h-4 w-4 opacity-0 group-hover:opacity-100 -translate-x-3 group-hover:translate-x-0 transition-all" />
        </div>
      </Link>
    </Button>
  );
}