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
  ShieldCheck,
  ClipboardList,
  ChevronRight,
  Star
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

  // Streak logic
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
        updateDocumentNonBlocking(statsDocRef, {
          streak: (stats.streak || 0) + 1,
          lastActive: serverTimestamp()
        });
      } else if (diffInDays > 1) {
        streakUpdated.current = true;
        updateDocumentNonBlocking(statsDocRef, {
          streak: 1,
          lastActive: serverTimestamp()
        });
      } else if (diffInDays === 0 && !stats.lastActive) {
        streakUpdated.current = true;
        updateDocumentNonBlocking(statsDocRef, {
          lastActive: serverTimestamp()
        });
      }
    };

    checkStreak();
  }, [stats, statsDocRef]);

  // Backlog Logic Implementation
  useEffect(() => {
    if (!subjects || !user || !firestore || backlogChecked.current) return;

    const checkBacklogs = async () => {
      backlogChecked.current = true;
      const now = new Date();
      now.setHours(0, 0, 0, 0);

      for (const subject of subjects) {
        if (!subject.last_update) continue;

        const lastUpdateDate = subject.last_update.toDate ? subject.last_update.toDate() : new Date(subject.last_update);
        const lastUpdateMidnight = new Date(lastUpdateDate);
        lastUpdateMidnight.setHours(0, 0, 0, 0);

        const diffInDays = Math.floor((now.getTime() - lastUpdateMidnight.getTime()) / (1000 * 60 * 60 * 24));

        if (diffInDays > 1) {
          const missedDays = diffInDays - 1;
          const daysLeft = calculateDaysLeft(subject.exam_date);
          const remainingTopics = (subject.total_topics || 0) - (subject.completed_topics || 0);

          if (daysLeft > 0 && remainingTopics > 0) {
            const dailyTarget = remainingTopics / daysLeft;
            const addedBacklog = Math.round(dailyTarget * missedDays);

            if (addedBacklog > 0) {
              const subjectRef = doc(firestore, "users", user.uid, "subjects", subject.id);
              updateDocumentNonBlocking(subjectRef, {
                backlog_topics: (subject.backlog_topics || 0) + addedBacklog,
                last_update: serverTimestamp()
              });
            }
          }
        }
      }
    };

    checkBacklogs();
  }, [subjects, user, firestore]);

  if (subjectsLoading || statsLoading) return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4">
        <div className="h-4 w-24 bg-muted animate-pulse rounded" />
        <div className="h-10 w-64 bg-muted animate-pulse rounded" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-32 rounded-2xl bg-muted animate-pulse" />
        ))}
      </div>
    </div>
  );

  const safeSubjects = subjects || [];
  const totalTopics = safeSubjects.reduce((acc, s) => acc + (s.total_topics || 0), 0);
  const completedTopics = safeSubjects.reduce((acc, s) => acc + (s.completed_topics || 0), 0);
  const overallProgress = totalTopics > 0 ? (completedTopics / totalTopics) * 100 : 0;

  const weakestSubject = [...safeSubjects].sort((a, b) => {
    const progressA = (a.completed_topics / (a.total_topics || 1)) || 0;
    const progressB = (b.completed_topics / (b.total_topics || 1)) || 0;
    return progressA - progressB;
  })[0];

  const highestStressSubject = [...safeSubjects].sort((a, b) => calculateStress(b) - calculateStress(a))[0];
  const closestExamSubject = [...safeSubjects].sort((a, b) => calculateDaysLeft(a.exam_date) - calculateDaysLeft(b.exam_date))[0];
  const totalRemainingTopics = safeSubjects.reduce((acc, s) => {
    return acc + ((s.total_topics || 0) - (s.completed_topics || 0) + (s.backlog_topics || 0));
  }, 0);

  return (
    <div className="max-w-[1400px] mx-auto space-y-12 pb-20">
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-black border-primary/20 bg-primary/5 text-primary">
            Academic Pulse
          </Badge>
          {stats && stats.streak > 0 && (
            <Badge className="bg-orange-500 hover:bg-orange-600 text-white border-none gap-1.5 font-black py-1 px-3">
              <Flame className="h-3.5 w-3.5 fill-white" />
              {stats.streak} DAY STREAK
            </Badge>
          )}
        </div>
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-2">
            <h1 className="text-4xl md:text-6xl font-black font-headline tracking-tighter text-foreground">Scholar Overview</h1>
            <p className="text-muted-foreground text-lg max-w-2xl font-medium">Your centralized command center for academic intelligence and workload optimization.</p>
          </div>
          
          {stats && (
            <div className="bg-card p-5 rounded-3xl shadow-xl border border-border/50 flex items-center gap-5 min-w-[320px]">
              <div className="h-14 w-14 bg-primary/10 rounded-2xl flex items-center justify-center text-primary group transition-all duration-300">
                <Trophy className="h-7 w-7 group-hover:scale-110" />
              </div>
              <div className="space-y-2 flex-1">
                <div className="flex justify-between items-end">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Mastery Rank</span>
                    <span className="text-lg font-black text-foreground">Level {stats.level}</span>
                  </div>
                  <span className="text-[11px] font-black text-primary bg-primary/5 px-2 py-0.5 rounded-lg">{Math.round(stats.xp || 0)} / 100 XP</span>
                </div>
                <Progress value={stats.xp || 0} className="h-2.5 bg-muted/50" indicatorClassName="bg-primary shadow-[0_0_10px_hsl(var(--primary)/0.3)]" />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard 
          title="Mastery Level" 
          value={`${overallProgress.toFixed(1)}%`} 
          subValue="Cumulative completion"
          icon={<TrendingUp className="h-5 w-5" />}
          progress={overallProgress}
          primary
        />
        <StatCard 
          title="Growth Priority" 
          value={weakestSubject?.name || "No data"} 
          subValue="Lowest completion rate"
          icon={<Target className="h-5 w-5" />}
          color="destructive"
        />
        <StatCard 
          title="Pressure Alert" 
          value={highestStressSubject?.name || "No data"} 
          subValue={highestStressSubject ? `Stress Index: ${calculateStress(highestStressSubject).toFixed(1)}` : "All systems normal"}
          icon={<AlertTriangle className="h-5 w-5" />}
          color="warning"
        />
        <StatCard 
          title="Next Deadline" 
          value={closestExamSubject?.name || "No data"} 
          subValue={closestExamSubject ? `${calculateDaysLeft(closestExamSubject.exam_date)} days remaining` : "No exams set"}
          icon={<Calendar className="h-5 w-5" />}
          color="secondary"
        />
        <StatCard 
          title="Active Portfolio" 
          value={safeSubjects.length.toString()} 
          subValue="Registered modules"
          icon={<ClipboardList className="h-5 w-5" />}
        />
        <StatCard 
          title="Workload Depth" 
          value={totalRemainingTopics.toString()} 
          subValue="Total topics outstanding"
          icon={<Layers className="h-5 w-5" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="shadow-2xl border-none overflow-hidden bg-card/50">
          <CardHeader className="p-8 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl font-black font-headline">Quick Actions</CardTitle>
                <CardDescription className="text-base font-medium">Fast access to preparation tools</CardDescription>
              </div>
              <Zap className="h-8 w-8 text-primary opacity-20" />
            </div>
          </CardHeader>
          <CardContent className="p-8 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
            <ActionLink href="/update-progress" icon={<Star />} label="Log Progress" color="primary" />
            <ActionLink href="/daily-plan" icon={<Calendar />} label="Today's Load" color="primary" />
            <ActionLink href="/stress-meter" icon={<Zap />} label="Stress Pulse" color="secondary" />
            <ActionLink href="/analytics" icon={<TrendingUp />} label="Deep Insights" color="destructive" />
          </CardContent>
        </Card>

        <Card className="shadow-2xl border-none overflow-hidden bg-card/50">
          <CardHeader className="p-8 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl font-black font-headline">Roadmap Overview</CardTitle>
                <CardDescription className="text-base font-medium">High-level preparation tracking</CardDescription>
              </div>
              <BookOpen className="h-8 w-8 text-primary opacity-20" />
            </div>
          </CardHeader>
          <CardContent className="p-8 space-y-6 pt-4">
            {safeSubjects.length === 0 ? (
              <div className="text-center py-10 space-y-4">
                <p className="text-muted-foreground font-medium">No subjects registered yet.</p>
                <Button asChild variant="outline" className="rounded-xl">
                  <Link href="/subjects/add">Register First Subject</Link>
                </Button>
              </div>
            ) : (
              safeSubjects.slice(0, 4).map(subject => {
                const progress = (subject.completed_topics / subject.total_topics) * 100 || 0;
                return (
                  <div key={subject.id} className="space-y-3 group cursor-default">
                    <div className="flex justify-between items-center">
                      <span className="font-black text-foreground group-hover:text-primary transition-colors truncate max-w-[200px]">{subject.name}</span>
                      <span className="text-xs font-black text-primary bg-primary/5 px-2 py-0.5 rounded-full">{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2.5 bg-muted/50" indicatorClassName="bg-primary" />
                  </div>
                );
              })
            )}
            {safeSubjects.length > 4 && (
              <Button asChild variant="ghost" className="w-full h-12 rounded-xl text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-primary group">
                <Link href="/progress">
                  View All Modules <ChevronRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, subValue, icon, progress, primary, color }: any) {
  return (
    <Card className={cn(
      "border-none shadow-xl transition-all duration-300 group hover:translate-y-[-4px]",
      primary ? "bg-primary text-primary-foreground" : "bg-card"
    )}>
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <span className={cn("text-[10px] font-black uppercase tracking-widest", primary ? "opacity-80" : "text-muted-foreground")}>{title}</span>
        <div className={cn(
          "p-2 rounded-xl",
          primary ? "bg-white/20" : "bg-muted group-hover:bg-primary/10 group-hover:text-primary transition-colors"
        )}>
          {icon}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-3xl font-black tracking-tight truncate">{value}</div>
        {progress !== undefined ? (
          <div className="space-y-2">
            <Progress value={progress} className="h-2 bg-white/20" indicatorClassName="bg-white" />
            <p className="text-[10px] font-black uppercase tracking-tighter opacity-70 italic">{subValue}</p>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className={cn(
              "h-1.5 w-1.5 rounded-full",
              color === 'destructive' ? "bg-destructive animate-pulse" :
              color === 'warning' ? "bg-orange-500 animate-pulse" :
              color === 'secondary' ? "bg-secondary animate-pulse" :
              "bg-primary/40"
            )} />
            <p className={cn("text-[10px] font-bold uppercase tracking-widest", primary ? "opacity-80" : "text-muted-foreground")}>{subValue}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ActionLink({ href, icon, label, color }: any) {
  const colors: any = {
    primary: "hover:border-primary hover:bg-primary/5 text-primary",
    secondary: "hover:border-secondary hover:bg-secondary/5 text-secondary",
    destructive: "hover:border-destructive hover:bg-destructive/5 text-destructive",
  };
  
  return (
    <Button variant="outline" className={cn(
      "h-24 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-2 group shadow-sm bg-card",
      colors[color]
    )} asChild>
      <Link href={href}>
        <div className="p-2.5 rounded-xl group-hover:scale-110 transition-transform">
          {icon}
        </div>
        <span className="font-black text-[10px] uppercase tracking-[0.2em]">{label}</span>
      </Link>
    </Button>
  );
}
