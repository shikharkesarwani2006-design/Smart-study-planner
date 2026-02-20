
"use client";

import { useEffect, useRef } from "react";
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from "@/firebase";
import { collection, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { 
  Trophy, 
  Flame, 
  TrendingUp, 
  AlertTriangle, 
  Zap, 
  Calendar,
  ChevronRight,
  BookOpen,
  ArrowUpRight,
  Target,
  Layers,
  Activity,
  ShieldCheck,
  ClipboardList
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
        await updateDoc(statsDocRef, {
          streak: (stats.streak || 0) + 1,
          lastActive: serverTimestamp()
        });
      } else if (diffInDays > 1) {
        streakUpdated.current = true;
        await updateDoc(statsDocRef, {
          streak: 1,
          lastActive: serverTimestamp()
        });
      } else if (diffInDays === 0 && !stats.lastActive) {
        streakUpdated.current = true;
        await updateDoc(statsDocRef, {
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

        // Normalize dates to midnight for day-based comparison
        const lastUpdateDate = subject.last_update.toDate ? subject.last_update.toDate() : new Date(subject.last_update);
        const lastUpdateMidnight = new Date(lastUpdateDate);
        lastUpdateMidnight.setHours(0, 0, 0, 0);

        const diffInDays = Math.floor((now.getTime() - lastUpdateMidnight.getTime()) / (1000 * 60 * 60 * 24));

        // If last update was more than 1 day ago (e.g., today is Friday, last update was Wednesday, Thursday was missed)
        if (diffInDays > 1) {
          const missedDays = diffInDays - 1;
          const daysLeft = calculateDaysLeft(subject.exam_date);
          const remainingTopics = (subject.total_topics || 0) - (subject.completed_topics || 0);

          if (daysLeft > 0 && remainingTopics > 0) {
            // Formula: backlog_topics += round((remaining_topics / days_left) * missed_days)
            const dailyTarget = remainingTopics / daysLeft;
            const addedBacklog = Math.round(dailyTarget * missedDays);

            if (addedBacklog > 0) {
              const subjectRef = doc(firestore, "users", user.uid, "subjects", subject.id);
              // Use non-blocking update to avoid UI lag, reset last_update to prevent immediate re-trigger
              updateDoc(subjectRef, {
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
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
      <div className="space-y-4">
        <div className="h-4 w-24 bg-slate-200 animate-pulse rounded" />
        <div className="h-10 w-64 bg-slate-200 animate-pulse rounded" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-32 rounded-2xl bg-slate-100 animate-pulse border shadow-sm" />
        ))}
      </div>
    </div>
  );

  const safeSubjects = subjects || [];
  
  // 1. Overall Completion Percentage
  const totalTopics = safeSubjects.reduce((acc, s) => acc + (s.total_topics || 0), 0);
  const completedTopics = safeSubjects.reduce((acc, s) => acc + (s.completed_topics || 0), 0);
  const overallProgress = totalTopics > 0 ? (completedTopics / totalTopics) * 100 : 0;

  // 2. Weakest Subject (lowest percentage)
  const weakestSubject = [...safeSubjects].sort((a, b) => {
    const progressA = (a.completed_topics / (a.total_topics || 1)) || 0;
    const progressB = (b.completed_topics / (b.total_topics || 1)) || 0;
    return progressA - progressB;
  })[0];

  // 3. Highest Stress Subject
  const highestStressSubject = [...safeSubjects].sort((a, b) => calculateStress(b) - calculateStress(a))[0];

  // 4. Closest Exam
  const closestExamSubject = [...safeSubjects].sort((a, b) => calculateDaysLeft(a.exam_date) - calculateDaysLeft(b.exam_date))[0];

  // 5. Total Subjects
  const totalSubjectsCount = safeSubjects.length;

  // 6. Total Remaining Topics
  const totalRemainingTopics = safeSubjects.reduce((acc, s) => {
    return acc + ((s.total_topics || 0) - (s.completed_topics || 0) + (s.backlog_topics || 0));
  }, 0);

  return (
    <div className="p-6 md:p-8 space-y-10 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="px-3 py-1 text-[10px] uppercase tracking-widest font-black border-primary/20 bg-primary/5 text-primary">
            Academic Pulse
          </Badge>
          {stats && stats.streak > 0 && (
            <Badge className="bg-orange-500 text-white border-none gap-1 font-black">
              <Flame className="h-3 w-3 fill-white" />
              {stats.streak} DAY STREAK
            </Badge>
          )}
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-4xl md:text-5xl font-black font-headline tracking-tight text-slate-900 dark:text-slate-50">Scholar Overview</h1>
            <p className="text-muted-foreground text-lg max-w-2xl font-medium">Your centralized command center for academic intelligence and workload optimization.</p>
          </div>
          {stats && (
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 flex items-center gap-4 min-w-[200px]">
              <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                <Trophy className="h-6 w-6" />
              </div>
              <div className="space-y-1 flex-1">
                <div className="flex justify-between items-end">
                  <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Rank {stats.level}</span>
                  <span className="text-[10px] font-black text-primary">{Math.round(stats.xp || 0)}/100 XP</span>
                </div>
                <Progress value={stats.xp || 0} className="h-1.5" />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Card 1: Overall Completion */}
        <Card className="relative overflow-hidden border-none shadow-xl bg-gradient-to-br from-primary to-blue-700 text-white group hover:scale-[1.02] transition-transform">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black uppercase tracking-widest opacity-80">Mastery Level</CardTitle>
            <TrendingUp className="h-5 w-5 opacity-80" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-4xl font-black">{overallProgress.toFixed(1)}%</div>
            <Progress value={overallProgress} className="h-2.5 bg-white/20" indicatorClassName="bg-white" />
            <p className="text-[10px] font-bold italic opacity-70">Cumulative progress across modules</p>
          </CardContent>
        </Card>

        {/* Card 2: Weakest Subject */}
        <Card className="border-none shadow-xl bg-white dark:bg-slate-900 group hover:scale-[1.02] transition-transform">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black text-muted-foreground uppercase tracking-widest">Growth Priority</CardTitle>
            <Target className="h-5 w-5 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-50 truncate">
              {weakestSubject?.name || "No data"}
            </div>
            <div className="flex items-center gap-1.5 mt-3 text-xs font-black text-destructive">
              <Activity className="h-3.5 w-3.5" />
              Lowest completion rate identified
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Highest Stress */}
        <Card className="border-none shadow-xl bg-white dark:bg-slate-900 group hover:scale-[1.02] transition-transform">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black text-muted-foreground uppercase tracking-widest">Pressure Alert</CardTitle>
            <AlertTriangle className="h-5 w-5 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-50 truncate">
              {highestStressSubject?.name || "No data"}
            </div>
            {highestStressSubject && (
              <div className="flex items-center gap-1.5 mt-3 text-xs font-black text-orange-600">
                <Zap className="h-3.5 w-3.5" />
                Stress Index: {calculateStress(highestStressSubject).toFixed(1)}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Card 4: Closest Exam */}
        <Card className="border-none shadow-xl bg-white dark:bg-slate-900 group hover:scale-[1.02] transition-transform">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black text-muted-foreground uppercase tracking-widest">Next Deadline</CardTitle>
            <Calendar className="h-5 w-5 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-50 truncate">
              {closestExamSubject?.name || "No data"}
            </div>
            {closestExamSubject && (
              <div className="flex items-center gap-1.5 mt-3 text-xs font-black text-secondary">
                <ShieldCheck className="h-3.5 w-3.5" />
                {calculateDaysLeft(closestExamSubject.exam_date)} days remaining
              </div>
            )}
          </CardContent>
        </Card>

        {/* Card 5: Total Subjects */}
        <Card className="border-none shadow-xl bg-white dark:bg-slate-900 group hover:scale-[1.02] transition-transform">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black text-muted-foreground uppercase tracking-widest">Active Portfolio</CardTitle>
            <ClipboardList className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-slate-900 dark:text-slate-50">{totalSubjectsCount}</div>
            <p className="text-[10px] font-bold text-muted-foreground mt-3 uppercase tracking-tighter">Registered modules</p>
          </CardContent>
        </Card>

        {/* Card 6: Total Remaining Topics */}
        <Card className="border-none shadow-xl bg-white dark:bg-slate-900 group hover:scale-[1.02] transition-transform">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black text-muted-foreground uppercase tracking-widest">Workload Depth</CardTitle>
            <Layers className="h-5 w-5 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-slate-900 dark:text-slate-50">{totalRemainingTopics}</div>
            <p className="text-[10px] font-bold text-muted-foreground mt-3 uppercase tracking-tighter">Total topics outstanding</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="shadow-2xl border-none bg-white dark:bg-slate-900 overflow-hidden">
          <CardHeader className="border-b border-slate-50 dark:border-slate-800">
            <CardTitle className="text-2xl font-black font-headline text-slate-900 dark:text-slate-50">Quick Actions</CardTitle>
            <CardDescription className="text-base font-medium">Fast access to preparation tools</CardDescription>
          </CardHeader>
          <CardContent className="p-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Button variant="outline" className="h-20 rounded-2xl border-2 hover:border-primary hover:bg-primary/5 transition-all flex flex-col items-center justify-center gap-1 group" asChild>
              <Link href="/update-progress">
                <Activity className="h-5 w-5 text-primary" />
                <span className="font-black text-xs uppercase tracking-widest">Log Progress</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-20 rounded-2xl border-2 hover:border-primary hover:bg-primary/5 transition-all flex flex-col items-center justify-center gap-1 group" asChild>
              <Link href="/daily-plan">
                <Calendar className="h-5 w-5 text-primary" />
                <span className="font-black text-xs uppercase tracking-widest">Today's Load</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-20 rounded-2xl border-2 hover:border-secondary hover:bg-secondary/5 transition-all flex flex-col items-center justify-center gap-1 group" asChild>
              <Link href="/stress-meter">
                <Zap className="h-5 w-5 text-secondary" />
                <span className="font-black text-xs uppercase tracking-widest">Stress Pulse</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-20 rounded-2xl border-2 hover:border-destructive hover:bg-destructive/5 transition-all flex flex-col items-center justify-center gap-1 group" asChild>
              <Link href="/analytics">
                <TrendingUp className="h-5 w-5 text-destructive" />
                <span className="font-black text-xs uppercase tracking-widest">Deep Insights</span>
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="shadow-2xl border-none bg-white dark:bg-slate-900 overflow-hidden">
          <CardHeader className="border-b border-slate-50 dark:border-slate-800">
            <CardTitle className="text-2xl font-black font-headline text-slate-900 dark:text-slate-50">Roadmap Overview</CardTitle>
            <CardDescription className="text-base font-medium">High-level preparation tracking</CardDescription>
          </CardHeader>
          <CardContent className="p-8 space-y-6">
            {safeSubjects.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-sm font-bold text-muted-foreground">No subjects found. Start by adding one.</p>
                <Link href="/subjects/add" className="mt-4 inline-block text-primary font-black text-xs uppercase tracking-widest underline underline-offset-4">Add Subject</Link>
              </div>
            ) : (
              safeSubjects.slice(0, 4).map(subject => {
                const progress = (subject.completed_topics / subject.total_topics) * 100 || 0;
                return (
                  <div key={subject.id} className="space-y-2">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-black text-slate-700 dark:text-slate-300 truncate max-w-[200px]">{subject.name}</span>
                      <span className="font-bold text-primary">{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
