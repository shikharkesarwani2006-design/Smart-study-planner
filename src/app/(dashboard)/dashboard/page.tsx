"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase, updateDocumentNonBlocking } from "@/firebase";
import { collection, doc, serverTimestamp } from "firebase/firestore";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
  ArrowUpRight,
  ShieldAlert,
  HeartPulse,
  AlertTriangle
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { calculateDaysLeft, calculateStress, calculateRisk } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const streakUpdated = useRef(false);
  const backlogChecked = useRef(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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

  const metrics = useMemo(() => {
    if (!subjects || !mounted) return null;
    
    const safeSubjects = subjects || [];
    const totalT = safeSubjects.reduce((acc, s) => acc + (s.total_topics || 0), 0);
    const completedT = safeSubjects.reduce((acc, s) => acc + (s.completed_topics || 0), 0);
    const overallP = totalT > 0 ? (completedT / totalT) * 100 : 0;
    
    const remainingT = safeSubjects.reduce((acc, s) => acc + ((s.total_topics || 0) - (s.completed_topics || 0) + (s.backlog_topics || 0)), 0);
    
    const exams = safeSubjects.map(s => calculateDaysLeft(s.exam_date));
    const closestE = exams.length > 0 ? Math.min(...exams) : null;
    
    const stressLevels = safeSubjects.map(s => calculateStress(s));
    const avgStress = stressLevels.length > 0 ? stressLevels.reduce((a, b) => a + b, 0) / stressLevels.length : 0;
    
    let riskLabel = "Low";
    let riskVariant: "default" | "primary" | "warning" | "destructive" = "default";
    if (avgStress > 12) { riskLabel = "Critical"; riskVariant = "destructive"; }
    else if (avgStress > 8) { riskLabel = "High"; riskVariant = "destructive"; }
    else if (avgStress > 4) { riskLabel = "Moderate"; riskVariant = "warning"; }

    const consistency = stats ? Math.min((stats.streak / 7) * 100, 100) : 0;

    return {
      overallProgress: overallP,
      remainingTopics: remainingT,
      closestExam: closestE,
      burnoutRisk: riskLabel,
      riskVariant,
      consistency,
      activeSubjects: safeSubjects.length
    };
  }, [subjects, stats, mounted]);

  if (subjectsLoading || statsLoading || !mounted) return (
    <div className="space-y-12 page-transition p-12">
      <div className="flex flex-col gap-6">
        <div className="h-6 w-32 bg-white/5 animate-pulse rounded-full" />
        <div className="h-16 w-80 bg-white/5 animate-pulse rounded-2xl" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-44 rounded-[40px] bg-white/5 animate-pulse" />
        ))}
      </div>
    </div>
  );

  return (
    <div className="max-w-[1400px] mx-auto space-y-32 pb-48 px-4">
      <section className="relative pt-12 md:pt-24">
        <div className="absolute -top-64 -left-64 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[180px] pointer-events-none animate-pulse opacity-40" />
        
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-24 relative z-10">
          <div className="space-y-12 max-w-5xl">
            <div className="flex items-center gap-6 animate-in slide-in-from-left-8 duration-1000">
              <Badge variant="outline" className="px-6 py-2 border-primary/20 bg-primary/5 text-primary text-[10px] uppercase font-black tracking-[0.6em] rounded-full">
                Overview
              </Badge>
              <div className="h-px w-24 bg-gradient-to-r from-primary/40 to-transparent" />
            </div>
            
            <div className="space-y-8">
              <h1 className="text-6xl md:text-7xl font-headline tracking-tighter text-white animate-in slide-in-from-bottom-12 duration-1000">
                Study <br />
                <span className="text-primary italic opacity-90">Dashboard.</span>
              </h1>
              <p className="max-w-3xl text-muted-foreground/60 text-xl md:text-3xl font-medium animate-in fade-in duration-1000 leading-relaxed">
                Welcome back. You are currently tracking <span className="text-white font-bold">{metrics?.activeSubjects || 0} subjects</span>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-10 pt-8 animate-in zoom-in-95 duration-1000">
              <Button size="lg" className="rounded-full h-14 px-10 text-lg font-black group shadow-[0_30px_60px_-15px_rgba(14,165,233,0.4)] transition-all hover:scale-105 active:scale-95" asChild>
                <Link href="/update-progress">
                  Update Progress
                  <ChevronRight className="ml-4 h-6 w-6 group-hover:translate-x-2 transition-transform" />
                </Link>
              </Button>
              {stats && (
                <div className="flex items-center gap-8 px-10 h-14 rounded-full glass-morphism border-white/5 bg-white/[0.01]">
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] font-black uppercase text-white/20 tracking-widest">Streak</span>
                    <span className="text-2xl font-black text-white">{stats.streak} Days</span>
                  </div>
                  <div className="p-2.5 bg-orange-500/10 rounded-2xl text-orange-500 animate-float">
                    <Flame className="h-6 w-6 fill-orange-500/20 shadow-[0_0_20px_rgba(249,115,22,0.4)]" />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="xl:w-[480px] animate-in slide-in-from-right-12 duration-1000">
            {stats && (
              <Card className="p-16 rounded-[64px] border-white/5 bg-black/40 backdrop-blur-3xl relative overflow-hidden group shadow-3xl">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent opacity-40" />
                <div className="relative z-10 space-y-16">
                  <div className="flex items-center justify-between">
                    <div className="p-6 bg-primary/10 rounded-3xl text-primary glow-primary">
                      <Cpu className="h-10 w-10" />
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-[10px] font-black uppercase text-primary/40 tracking-widest mb-1">Status</span>
                      <Badge variant="outline" className="px-6 py-2 border-primary/20 bg-primary/5 text-primary uppercase font-black tracking-widest text-[10px] rounded-full">Level {stats.level}</Badge>
                    </div>
                  </div>
                  <div className="space-y-8">
                    <div className="flex justify-between items-end px-2">
                      <div className="space-y-2">
                        <span className="text-[11px] font-black uppercase text-white/20 tracking-widest">Experience</span>
                        <h3 className="text-5xl font-black text-white tabular-nums tracking-tighter">Level {stats.level}</h3>
                      </div>
                      <span className="text-[14px] font-black text-primary uppercase tracking-widest">{Math.round(stats.xp || 0)}/100 XP</span>
                    </div>
                    <Progress value={stats.xp || 0} className="h-6 bg-white/5 border-none p-1" indicatorClassName="bg-gradient-to-r from-blue-600 to-cyan-400 shadow-[0_0_30px_rgba(14,165,233,0.5)]" />
                  </div>
                </div>
              </Card>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
        <CommandStatCard 
          title="Overall Mastery" 
          value={`${metrics?.overallProgress.toFixed(1)}%`} 
          desc="Completion rate across all subjects." 
          icon={<Orbit />} 
          variant="primary" 
        />
        <CommandStatCard 
          title="Consistency" 
          value={`${metrics?.consistency.toFixed(0)}%`} 
          desc="Engagement score based on streak." 
          icon={<Activity />} 
          variant="secondary" 
        />
        <CommandStatCard 
          title="Burnout Risk" 
          value={metrics?.burnoutRisk || "Low"} 
          desc="Stress levels and workload safety." 
          icon={<HeartPulse />} 
          variant={metrics?.riskVariant || "default"} 
        />
        <CommandStatCard 
          title="Closest Exam" 
          value={metrics?.closestExam !== null ? `${metrics.closestExam}d` : "N/A"} 
          desc="Days left until your next big test." 
          icon={<Calendar />} 
          variant="warning" 
        />
        <CommandStatCard 
          title="Active Load" 
          value={metrics?.activeSubjects.toString() || "0"} 
          desc="Current subjects in rotation." 
          icon={<ClipboardList />} 
          variant="default" 
        />
        <CommandStatCard 
          title="Pending Topics" 
          value={metrics?.remainingTopics.toString() || "0"} 
          desc="Total topics left to master." 
          icon={<Layers />} 
          variant="default" 
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-16">
        <Card className="xl:col-span-2 overflow-hidden relative group border-white/5 bg-white/[0.01] hover-lift rounded-[64px] border-dashed p-16 md:p-24">
          <div className="absolute -right-32 -bottom-32 opacity-[0.02] group-hover:scale-125 transition-all duration-1000">
            <Sparkles className="h-[600px] w-[600px] text-primary" />
          </div>
          <div className="relative z-10 space-y-16">
            <div className="space-y-4">
              <div className="flex items-center gap-6">
                <div className="h-3 w-3 rounded-full bg-primary animate-pulse shadow-[0_0_15px_rgba(14,165,233,0.8)]" />
                <h2 className="text-6xl font-black tracking-tighter text-white">Quick Actions</h2>
              </div>
              <p className="text-2xl font-medium text-muted-foreground/50 max-w-2xl">Shortcuts to manage your progress and plan your sessions.</p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-12">
              <OperationButton href="/update-progress" icon={<Star />} label="Log Progress" color="primary" />
              <OperationButton href="/daily-plan" icon={<Calendar />} label="Daily Tasks" color="cyan" />
              <OperationButton href="/stress-meter" icon={<Zap />} label="Stress Check" color="orange" />
              <OperationButton href="/analytics" icon={<TrendingUp />} label="Analytics" color="destructive" />
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden border-white/5 bg-white/[0.01] flex flex-col hover-lift rounded-[64px] p-16 md:p-20">
          <div className="space-y-16 flex flex-col h-full">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-4xl font-black tracking-tighter text-white">Risk Predictor</h3>
                <ShieldAlert className="h-12 w-12 text-primary/20" />
              </div>
              <p className="text-lg font-medium text-muted-foreground/40 uppercase tracking-widest text-[11px]">Exam success probability</p>
            </div>
            
            <div className="space-y-12 flex-1 overflow-y-auto custom-scrollbar pr-2">
              {(subjects || []).length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-12 opacity-20">
                  <BookOpen className="h-24 w-24" />
                  <p className="font-black uppercase tracking-widest text-[10px]">No subjects found</p>
                  <Button asChild variant="outline" className="h-20 px-12 border-dashed rounded-full border-white/10 hover:bg-white/5">
                    <Link href="/subjects/add">Add a Subject</Link>
                  </Button>
                </div>
              ) : (
                (subjects || []).slice(0, 5).map(subject => {
                  const risk = calculateRisk(subject);
                  const progress = (subject.completed_topics / subject.total_topics) * 100 || 0;
                  
                  return (
                    <div key={subject.id} className="space-y-5 group/item cursor-default border-b border-white/5 pb-8 last:border-0">
                      <div className="flex justify-between items-center">
                        <div className="flex flex-col gap-1">
                          <span className="font-black text-2xl text-white group-hover/item:text-primary transition-colors tracking-tighter">{subject.name}</span>
                          <div className="flex items-center gap-2">
                            <AlertTriangle className={cn(
                              "h-3 w-3",
                              risk === "High" ? "text-destructive" : risk === "Moderate" ? "text-orange-500" : "text-emerald-500"
                            )} />
                            <span className={cn(
                              "text-[9px] font-black uppercase tracking-widest",
                              risk === "High" ? "text-destructive" : risk === "Moderate" ? "text-orange-500" : "text-emerald-500"
                            )}>{risk} Risk</span>
                          </div>
                        </div>
                        <Badge variant="outline" className="px-4 py-1.5 rounded-xl border-primary/20 text-primary font-black text-[10px]">{Math.round(progress)}%</Badge>
                      </div>
                      <Progress 
                        value={progress} 
                        className="h-2 bg-white/5 border-none" 
                        indicatorClassName={cn(
                          "shadow-[0_0_15px_rgba(14,165,233,0.3)]",
                          risk === "High" ? "bg-destructive" : risk === "Moderate" ? "bg-orange-500" : "bg-emerald-500"
                        )} 
                      />
                    </div>
                  );
                })
              )}
            </div>
            
            <Button asChild variant="ghost" className="w-full h-20 rounded-full text-[11px] font-black uppercase tracking-widest group hover:bg-white/5 border border-white/5 mt-12 shrink-0">
              <Link href="/progress" className="flex items-center justify-center">
                Review All Risks <ChevronRight className="ml-4 h-6 w-6 group-hover:translate-x-2 transition-transform" />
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
    primary: "border-primary/20 hover:border-primary/40 text-primary bg-primary/5",
    destructive: "border-destructive/20 hover:border-destructive/40 text-destructive bg-destructive/5",
    warning: "border-orange-500/20 hover:border-orange-500/40 text-orange-500 bg-orange-500/5",
    secondary: "border-cyan-500/20 hover:border-cyan-500/40 text-cyan-500 bg-cyan-500/5",
    default: "border-white/5 hover:border-white/10 text-white bg-white/[0.01]"
  };

  return (
    <Card className={cn(
      "group relative p-16 rounded-[64px] transition-all duration-700 hover:-translate-y-4 overflow-hidden border shadow-3xl",
      variants[variant || 'default']
    )}>
      <div className="absolute top-0 right-0 p-16 opacity-[0.03] group-hover:scale-150 group-hover:rotate-12 transition-all duration-1000">
        {icon}
      </div>
      <div className="relative z-10 flex flex-col h-full justify-between gap-16">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-widest opacity-40">{title}</span>
          <div className="p-5 rounded-3xl bg-black/60 border border-white/5 shadow-2xl transition-all group-hover:scale-110 group-hover:rotate-6">
            {icon}
          </div>
        </div>
        <div className="space-y-6">
          <div className="text-6xl font-black tracking-tighter text-white group-hover:text-primary transition-colors truncate">
            {value}
          </div>
          <p className="text-[10px] font-black uppercase tracking-widest opacity-20 group-hover:opacity-60 transition-opacity leading-relaxed max-w-[90%]">
            {desc}
          </p>
        </div>
      </div>
    </Card>
  );
}

function OperationButton({ href, icon, label, color }: any) {
  const colors: any = {
    primary: "hover:bg-blue-600/5 hover:border-blue-500/30 text-blue-500",
    cyan: "hover:bg-cyan-600/5 hover:border-cyan-500/30 text-cyan-500",
    orange: "hover:bg-orange-600/5 hover:border-orange-500/30 text-orange-500",
    destructive: "hover:bg-destructive/5 hover:border-destructive/30 text-destructive"
  };

  return (
    <Button 
      variant="outline" 
      className={cn(
        "h-64 rounded-[48px] border-white/5 bg-black/20 backdrop-blur-3xl transition-all duration-700 flex flex-col items-center justify-center gap-10 group hover:scale-[1.02] shadow-2xl",
        colors[color]
      )} 
      asChild
    >
      <Link href={href}>
        <div className="p-8 bg-white/5 rounded-[32px] transition-all duration-700 group-hover:scale-110 group-hover:rotate-12 group-hover:bg-white/10 shadow-xl">
          {icon}
        </div>
        <div className="flex items-center gap-4">
          <span className="font-black text-[13px] uppercase tracking-widest text-white/30 group-hover:text-white transition-colors">{label}</span>
          <ArrowUpRight className="h-5 w-5 opacity-0 group-hover:opacity-100 -translate-x-4 group-hover:translate-x-0 transition-all duration-500" />
        </div>
      </Link>
    </Button>
  );
}
