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
  Target
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { calculateDaysLeft, calculateStress } from "@/lib/db";
import { Badge } from "@/components/ui/badge";

export default function DashboardPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const streakUpdated = useRef(false);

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

  if (subjectsLoading || statsLoading) return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
      <div className="space-y-4">
        <div className="h-4 w-24 bg-slate-200 animate-pulse rounded" />
        <div className="h-10 w-64 bg-slate-200 animate-pulse rounded" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-40 rounded-2xl bg-slate-100 animate-pulse border shadow-sm" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 h-80 rounded-2xl bg-slate-100 animate-pulse border shadow-sm" />
        <div className="h-80 rounded-2xl bg-slate-100 animate-pulse border shadow-sm" />
      </div>
    </div>
  );

  const safeSubjects = subjects || [];
  const totalTopics = safeSubjects.reduce((acc, s) => acc + (s.total_topics || 0), 0);
  const completedTopics = safeSubjects.reduce((acc, s) => acc + (s.completed_topics || 0), 0);
  const overallProgress = totalTopics > 0 ? (completedTopics / totalTopics) * 100 : 0;

  const sortedByProgress = [...safeSubjects].sort((a, b) => {
    const progressA = (a.completed_topics / a.total_topics) || 0;
    const progressB = (b.completed_topics / b.total_topics) || 0;
    return progressA - progressB;
  });

  const weakestSubject = sortedByProgress[0];
  const highestStressSubject = [...safeSubjects].sort((a, b) => calculateStress(b) - calculateStress(a))[0];
  const closestExamSubject = [...safeSubjects].sort((a, b) => calculateDaysLeft(a.exam_date) - calculateDaysLeft(b.exam_date))[0];

  return (
    <div className="p-6 md:p-8 space-y-10 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="px-3 py-1 text-[10px] uppercase tracking-widest font-black border-primary/20 bg-primary/5 text-primary">
            Academic Pulse
          </Badge>
        </div>
        <h1 className="text-4xl md:text-5xl font-black font-headline tracking-tight text-slate-900 dark:text-slate-50">Welcome, Scholar</h1>
        <p className="text-muted-foreground text-lg max-w-2xl font-medium">Your intelligent workspace for academic excellence and exam preparation.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="relative overflow-hidden border-none shadow-xl bg-gradient-to-br from-primary to-blue-700 text-white group hover:scale-[1.02] transition-transform">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black uppercase tracking-widest opacity-80">Preparation</CardTitle>
            <TrendingUp className="h-5 w-5 opacity-80 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-4xl font-black">{overallProgress.toFixed(1)}%</div>
            <Progress value={overallProgress} className="h-2.5 bg-white/20" indicatorClassName="bg-white" />
            <p className="text-[10px] font-bold italic opacity-70">Across {safeSubjects.length} subjects</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-xl bg-white dark:bg-slate-900 group hover:scale-[1.02] transition-transform">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black text-muted-foreground uppercase tracking-widest">Active Streak</CardTitle>
            <div className="p-2.5 bg-orange-50 dark:bg-orange-950/30 rounded-2xl">
              <Flame className="h-5 w-5 text-orange-500 animate-pulse" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-slate-900 dark:text-slate-50">{stats?.streak || 0} Days</div>
            <div className="flex items-center gap-1.5 mt-3 text-xs font-black text-orange-600 dark:text-orange-400">
              <ArrowUpRight className="h-3.5 w-3.5" />
              Keep the fire burning
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-xl bg-white dark:bg-slate-900 group hover:scale-[1.02] transition-transform">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black text-muted-foreground uppercase tracking-widest">Growth Rank</CardTitle>
            <div className="p-2.5 bg-yellow-50 dark:bg-yellow-950/30 rounded-2xl">
              <Trophy className="h-5 w-5 text-yellow-500" />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-4xl font-black text-slate-900 dark:text-slate-50">Level {stats?.level || 1}</div>
            <div className="space-y-2">
              <div className="flex justify-between items-center text-[10px] font-black text-muted-foreground uppercase tracking-tighter">
                <span>{stats?.xp || 0} XP</span>
                <span>{100 - (stats?.xp || 0)} XP TO NEXT</span>
              </div>
              <Progress value={stats?.xp || 0} className="h-2.5" indicatorClassName="bg-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-xl bg-white dark:bg-slate-900 group hover:scale-[1.02] transition-transform">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black text-muted-foreground uppercase tracking-widest">Total Subjects</CardTitle>
            <div className="p-2.5 bg-primary/5 dark:bg-primary/10 rounded-2xl">
              <BookOpen className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-4xl font-black text-slate-900 dark:text-slate-50">{safeSubjects.length}</div>
            <Link href="/subjects/add" className="inline-flex items-center gap-2 text-xs text-primary font-black hover:underline group">
              Register New 
              <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 shadow-2xl border-none bg-white dark:bg-slate-900 overflow-hidden">
          <CardHeader className="border-b border-slate-50 dark:border-slate-800 pb-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <CardTitle className="text-2xl font-black font-headline text-slate-900 dark:text-slate-50">Strategic Insights</CardTitle>
                <CardDescription className="text-base font-medium">Critical focus areas identified by our analysis engine</CardDescription>
              </div>
              <Zap className="h-7 w-7 text-primary fill-primary/20" />
            </div>
          </CardHeader>
          <CardContent className="p-6 md:p-8 grid gap-8 sm:grid-cols-3">
            <div className="p-6 rounded-3xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 flex flex-col gap-4 group hover:border-destructive/30 transition-all hover:bg-white dark:hover:bg-slate-800/40">
              <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-sm w-fit group-hover:scale-110 transition-transform">
                <Target className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest block mb-1">Weakest Subject</span>
                <p className="font-black text-lg text-slate-900 dark:text-slate-50 leading-tight">{weakestSubject?.name || "None Ready"}</p>
              </div>
              {weakestSubject && (
                <Badge variant="destructive" className="w-fit text-[9px] font-black px-2 py-0.5">PRIORITY 1</Badge>
              )}
            </div>

            <div className="p-6 rounded-3xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 flex flex-col gap-4 group hover:border-primary/30 transition-all hover:bg-white dark:hover:bg-slate-800/40">
              <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-sm w-fit group-hover:scale-110 transition-transform">
                <AlertTriangle className="h-5 w-5 text-primary" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest block mb-1">Highest Stress</span>
                <p className="font-black text-lg text-slate-900 dark:text-slate-50 leading-tight">{highestStressSubject?.name || "None Ready"}</p>
              </div>
              {highestStressSubject && (
                <p className="text-xs font-black text-primary">Score: {calculateStress(highestStressSubject).toFixed(1)}</p>
              )}
            </div>

            <div className="p-6 rounded-3xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 flex flex-col gap-4 group hover:border-secondary/30 transition-all hover:bg-white dark:hover:bg-slate-800/40">
              <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-sm w-fit group-hover:scale-110 transition-transform">
                <Calendar className="h-5 w-5 text-secondary" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest block mb-1">Next Exam</span>
                <p className="font-black text-lg text-slate-900 dark:text-slate-50 leading-tight">{closestExamSubject?.name || "None Ready"}</p>
              </div>
              {closestExamSubject && (
                <Badge variant="secondary" className="w-fit text-[9px] font-black px-2 py-0.5">
                  {calculateDaysLeft(closestExamSubject.exam_date)} DAYS
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-2xl border-none bg-white dark:bg-slate-900 overflow-hidden">
          <CardHeader className="border-b border-slate-50 dark:border-slate-800">
            <CardTitle className="text-2xl font-black font-headline text-slate-900 dark:text-slate-50">Roadmap</CardTitle>
            <CardDescription className="text-base font-medium">Progress tracking</CardDescription>
          </CardHeader>
          <CardContent className="p-6 flex flex-col gap-6">
            {safeSubjects.length === 0 ? (
              <div className="text-center py-12 flex flex-col items-center">
                <div className="p-5 bg-slate-50 dark:bg-slate-800 rounded-full mb-4">
                  <BookOpen className="h-10 w-10 text-slate-300 dark:text-slate-600" />
                </div>
                <p className="text-sm font-bold text-muted-foreground mb-6">No academic data available yet.</p>
                <Link href="/subjects/add">
                  <Button size="lg" className="rounded-2xl font-black shadow-lg">Start Planning</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                {safeSubjects.slice(0, 5).map(subject => {
                  const progress = (subject.completed_topics / subject.total_topics) * 100 || 0;
                  return (
                    <div key={subject.id} className="space-y-2 group">
                      <div className="flex justify-between items-center px-1">
                        <span className="text-sm font-black text-slate-700 dark:text-slate-300 truncate max-w-[160px]">{subject.name}</span>
                        <span className="text-[10px] font-black text-primary bg-primary/5 dark:bg-primary/10 px-2.5 py-1 rounded-full border border-primary/10">
                          {Math.round(progress)}%
                        </span>
                      </div>
                      <Progress value={progress} className="h-2" indicatorClassName="bg-primary" />
                    </div>
                  );
                })}
              </div>
            )}
            {safeSubjects.length > 0 && (
              <Button variant="outline" size="lg" asChild className="mt-4 rounded-2xl border-slate-200 dark:border-slate-800 font-black group">
                <Link href="/progress">
                  Analyze Full Progress 
                  <ChevronRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
