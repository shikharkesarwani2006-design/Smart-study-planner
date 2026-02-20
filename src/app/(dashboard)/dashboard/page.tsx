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
  AlertTriangle, 
  Zap, 
  Calendar,
  BookOpen,
  Target,
  Layers,
  Activity,
  ClipboardList,
  ChevronRight,
  Star,
  Sparkles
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
    <div className="space-y-12 animate-in fade-in duration-700">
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
    <div className="max-w-[1400px] mx-auto space-y-16 pb-32">
      {/* Hero Section */}
      <div className="flex flex-col gap-8 relative">
        <div className="absolute -top-20 -left-20 w-64 h-64 bg-primary/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="px-4 py-1.5 text-[10px] uppercase tracking-[0.4em] font-black border-primary/20 bg-primary/5 text-primary rounded-full">
            System Mainframe
          </Badge>
          {stats && stats.streak > 0 && (
            <Badge className="bg-orange-500 hover:bg-orange-600 text-white border-none gap-2 font-black py-1.5 px-4 rounded-full shadow-[0_0_15px_rgba(249,115,22,0.3)]">
              <Flame className="h-4 w-4 fill-white" />
              STREAK {stats.streak}D
            </Badge>
          )}
        </div>
        
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-12">
          <div className="space-y-4">
            <h1 className="text-5xl md:text-8xl font-black font-headline tracking-tighter text-white leading-[0.85]">
              Hello, <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400">Scholar.</span>
            </h1>
            <p className="text-muted-foreground/60 text-lg md:text-xl max-w-2xl font-medium tracking-tight">Your neural study operations are optimal. Proceed to mission parameters.</p>
          </div>
          
          {stats && (
            <Card className="p-8 rounded-[24px] flex items-center gap-6 min-w-[360px] relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="h-16 w-16 bg-primary/10 rounded-[20px] flex items-center justify-center text-primary shadow-[0_0_20px_rgba(14,165,233,0.1)] group-hover:scale-110 transition-all">
                <Sparkles className="h-8 w-8" />
              </div>
              <div className="space-y-3 flex-1 relative z-10">
                <div className="flex justify-between items-end">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black uppercase text-muted-foreground/40 tracking-[0.3em]">Mastery Rank</span>
                    <span className="text-xl font-black text-white">Tier {stats.level}</span>
                  </div>
                  <span className="text-[10px] font-black text-primary uppercase tracking-widest">{Math.round(stats.xp || 0)}/100 XP</span>
                </div>
                <Progress value={stats.xp || 0} className="h-3 bg-white/5 rounded-full" indicatorClassName="bg-gradient-to-r from-blue-500 to-cyan-400 shadow-[0_0_15px_rgba(14,165,233,0.5)]" />
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Metric Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <StatCard title="Overall Sync" value={`${overallProgress.toFixed(1)}%`} subValue="System mastery status" icon={<Activity />} progress={overallProgress} variant="primary" />
        <StatCard title="Priority Subject" value={weakestSubject?.name || "Initializing..."} subValue="Lowest mastery node" icon={<Target />} variant="destructive" />
        <StatCard title="System Stress" value={highestStressSubject?.name || "Optimal"} subValue={highestStressSubject ? `Pressure: ${calculateStress(highestStressSubject).toFixed(1)}` : "All systems normal"} icon={<Zap />} variant="warning" />
        <StatCard title="Time Horizon" value={closestExamSubject?.name || "Clear"} subValue={closestExamSubject ? `${calculateDaysLeft(closestExamSubject.exam_date)} days remaining` : "No deadlines found"} icon={<Calendar />} variant="secondary" />
        <StatCard title="Active Modules" value={safeSubjects.length.toString()} subValue="Loaded academic data" icon={<ClipboardList />} />
        <StatCard title="Workload Depth" value={totalRemainingTopics.toString()} subValue="Outstanding topic nodes" icon={<Layers />} />
      </div>

      {/* Action Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <Card className="overflow-hidden relative group">
          <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 group-hover:rotate-12 transition-all">
            <Zap className="h-32 w-32" />
          </div>
          <CardHeader className="p-10 pb-4">
            <CardTitle className="text-3xl">Quick Operations</CardTitle>
            <CardDescription className="text-lg">Fast access to preparation subsystems</CardDescription>
          </CardHeader>
          <CardContent className="p-10 grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6">
            <ActionLink href="/update-progress" icon={<Star />} label="Log Progress" color="primary" />
            <ActionLink href="/daily-plan" icon={<Calendar />} label="Mission Log" color="primary" />
            <ActionLink href="/stress-meter" icon={<Zap />} label="Stress Meter" color="secondary" />
            <ActionLink href="/analytics" icon={<TrendingUp />} label="Neural Intelligence" color="destructive" />
          </CardContent>
        </Card>

        <Card className="overflow-hidden group">
          <CardHeader className="p-10 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-3xl">Roadmap Status</CardTitle>
                <CardDescription className="text-lg">Module mastery tracking</CardDescription>
              </div>
              <BookOpen className="h-10 w-10 text-primary opacity-20" />
            </div>
          </CardHeader>
          <CardContent className="p-10 space-y-8 pt-6">
            {safeSubjects.length === 0 ? (
              <div className="text-center py-16 space-y-6">
                <p className="text-muted-foreground/60 font-medium">No module data detected.</p>
                <Button asChild variant="outline" className="h-12 px-8">
                  <Link href="/subjects/add">Initialize Module</Link>
                </Button>
              </div>
            ) : (
              safeSubjects.slice(0, 4).map(subject => {
                const progress = (subject.completed_topics / subject.total_topics) * 100 || 0;
                return (
                  <div key={subject.id} className="space-y-4 group/item cursor-default">
                    <div className="flex justify-between items-center">
                      <span className="font-black text-white group-hover/item:text-primary transition-colors truncate max-w-[200px]">{subject.name}</span>
                      <span className="text-[10px] font-black text-primary bg-primary/10 px-3 py-1 rounded-full">{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2 bg-white/5 rounded-full overflow-hidden" indicatorClassName="bg-primary" />
                  </div>
                );
              })
            )}
            {safeSubjects.length > 4 && (
              <Button asChild variant="ghost" className="w-full h-14 rounded-[18px] text-[10px] group">
                <Link href="/progress">
                  Access Full Roadmap <ChevronRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, subValue, icon, progress, variant }: any) {
  const variants: any = {
    primary: "border-primary/20",
    destructive: "border-destructive/20",
    warning: "border-orange-500/20",
    secondary: "border-secondary/20",
    default: "border-white/5"
  };
  
  return (
    <Card className={cn(
      "border border-transparent hover:border-white/10 group animate-in fade-in slide-in-from-bottom-4 duration-500",
      variant && variants[variant]
    )}>
      <CardHeader className="pb-4 flex flex-row items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground/40">{title}</span>
        <div className={cn(
          "p-3 rounded-[16px] transition-all duration-300 group-hover:scale-110",
          variant === 'primary' ? "bg-primary/10 text-primary shadow-[0_0_15px_rgba(14,165,233,0.1)]" : "bg-white/5 text-muted-foreground group-hover:text-white"
        )}>
          {icon}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="text-3xl font-black tracking-tighter text-white truncate">{value}</div>
        {progress !== undefined ? (
          <div className="space-y-3">
            <Progress value={progress} className="h-1.5 bg-white/5" indicatorClassName="bg-primary" />
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-primary/60">{subValue}</p>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className={cn(
              "h-2 w-2 rounded-full",
              variant === 'destructive' ? "bg-destructive animate-pulse" :
              variant === 'warning' ? "bg-orange-500 animate-pulse" :
              variant === 'secondary' ? "bg-secondary animate-pulse" :
              "bg-white/20"
            )} />
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground/40">{subValue}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ActionLink({ href, icon, label, color }: any) {
  return (
    <Button variant="outline" className="h-28 rounded-[24px] border-white/5 glass-morphism transition-all flex flex-col items-center justify-center gap-3 group hover:border-primary/30" asChild>
      <Link href={href}>
        <div className="p-3.5 bg-white/5 rounded-[16px] group-hover:scale-110 group-hover:bg-primary/10 group-hover:text-primary transition-all duration-300">
          {icon}
        </div>
        <span className="font-black text-[10px] uppercase tracking-[0.3em] text-muted-foreground group-hover:text-white">{label}</span>
      </Link>
    </Button>
  );
}
