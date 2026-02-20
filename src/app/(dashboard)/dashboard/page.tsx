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

  // Streak Management Logic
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
        // User returned exactly 1 day later, increment streak
        streakUpdated.current = true;
        await updateDoc(statsDocRef, {
          streak: (stats.streak || 0) + 1,
          lastActive: serverTimestamp()
        });
      } else if (diffInDays > 1) {
        // User missed at least one day, reset streak to 1
        streakUpdated.current = true;
        await updateDoc(statsDocRef, {
          streak: 1,
          lastActive: serverTimestamp()
        });
      } else if (diffInDays === 0 && !stats.lastActive) {
        // First time initialization if it wasn't set
        streakUpdated.current = true;
        await updateDoc(statsDocRef, {
          lastActive: serverTimestamp()
        });
      }
    };

    checkStreak();
  }, [stats, statsDocRef]);

  if (subjectsLoading || statsLoading) return (
    <div className="p-8 flex flex-col gap-6">
      <div className="h-8 w-48 bg-slate-200 animate-pulse rounded-md" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 rounded-xl bg-slate-100 animate-pulse border" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-64 rounded-xl bg-slate-100 animate-pulse border" />
        <div className="h-64 rounded-xl bg-slate-100 animate-pulse border" />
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
    <div className="p-6 md:p-8 flex flex-col gap-8 max-w-7xl mx-auto">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="px-2 py-0.5 text-[10px] uppercase tracking-wider font-bold">
            Academic Pulse
          </Badge>
        </div>
        <h1 className="text-4xl font-black font-headline tracking-tight text-slate-900">Welcome, Scholar</h1>
        <p className="text-muted-foreground text-lg">Your intelligent overview for exam success.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="relative overflow-hidden border-none shadow-lg bg-gradient-to-br from-primary to-blue-600 text-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-bold uppercase tracking-wider opacity-80">Preparation</CardTitle>
            <TrendingUp className="h-5 w-5 opacity-80" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black">{overallProgress.toFixed(1)}%</div>
            <Progress value={overallProgress} className="h-2 mt-4 bg-white/20" indicatorClassName="bg-white" />
            <p className="text-[10px] mt-2 opacity-70 font-medium italic">Total completion across {safeSubjects.length} subjects</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Active Streak</CardTitle>
            <div className="p-2 bg-orange-50 rounded-full">
              <Flame className="h-5 w-5 text-orange-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900">{stats?.streak || 0} Days</div>
            <div className="flex items-center gap-1 mt-2 text-xs font-semibold text-orange-600">
              <ArrowUpRight className="h-3 w-3" />
              Consistency is key
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg bg-white overflow-hidden group">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Growth Level</CardTitle>
            <div className="p-2 bg-yellow-50 rounded-full group-hover:bg-yellow-100 transition-colors">
              <Trophy className="h-5 w-5 text-yellow-500" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900">Rank {stats?.level || 1}</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[10px] font-black text-muted-foreground uppercase tracking-tighter">
                <span>{stats?.xp || 0} XP</span>
                <span>100 XP TO RANK {(stats?.level || 1) + 1}</span>
              </div>
              <Progress value={stats?.xp || 0} className="h-2" indicatorClassName="bg-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Active Subjects</CardTitle>
            <div className="p-2 bg-secondary/10 rounded-full text-secondary">
              <BookOpen className="h-5 w-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900">{safeSubjects.length}</div>
            <Link href="/subjects/add" className="text-xs text-primary font-bold hover:underline mt-2 inline-block">
              + Register New Subject
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 shadow-xl border-slate-100 bg-white">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-black font-headline text-slate-900">Priority Insights</CardTitle>
                <CardDescription>Automated detection of study bottlenecks</CardDescription>
              </div>
              <Zap className="h-6 w-6 text-primary fill-primary/20" />
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-3">
            <div className="p-5 rounded-2xl border-2 border-slate-50 bg-slate-50/30 flex flex-col gap-3 group hover:border-destructive/20 transition-all">
              <div className="p-2 bg-white rounded-lg shadow-sm w-fit">
                <Target className="h-4 w-4 text-destructive" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Weakest Link</span>
                <p className="font-bold text-slate-900 truncate">{weakestSubject?.name || "None"}</p>
              </div>
              {weakestSubject && (
                <div className="flex items-center gap-1.5">
                  <Badge variant="destructive" className="px-1.5 py-0 text-[9px] font-black">LOW PROGRESS</Badge>
                </div>
              )}
            </div>

            <div className="p-5 rounded-2xl border-2 border-slate-50 bg-slate-50/30 flex flex-col gap-3 group hover:border-primary/20 transition-all">
              <div className="p-2 bg-white rounded-lg shadow-sm w-fit">
                <AlertTriangle className="h-4 w-4 text-primary" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Peak Stress</span>
                <p className="font-bold text-slate-900 truncate">{highestStressSubject?.name || "None"}</p>
              </div>
              {highestStressSubject && (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-primary">Score: {calculateStress(highestStressSubject).toFixed(1)}</span>
                </div>
              )}
            </div>

            <div className="p-5 rounded-2xl border-2 border-slate-50 bg-slate-50/30 flex flex-col gap-3 group hover:border-secondary/20 transition-all">
              <div className="p-2 bg-white rounded-lg shadow-sm w-fit">
                <Calendar className="h-4 w-4 text-secondary" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Next Milestone</span>
                <p className="font-bold text-slate-900 truncate">{closestExamSubject?.name || "None"}</p>
              </div>
              {closestExamSubject && (
                <div className="flex items-center gap-1.5">
                  <Badge variant="secondary" className="px-1.5 py-0 text-[9px] font-black">
                    {calculateDaysLeft(closestExamSubject.exam_date)} DAYS LEFT
                  </Badge>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xl border-slate-100 bg-white overflow-hidden">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl font-black font-headline text-slate-900">Study Roadmap</CardTitle>
            <CardDescription>Recent progress per subject</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {safeSubjects.length === 0 ? (
              <div className="text-center py-10">
                <div className="mb-4 inline-flex p-3 bg-slate-50 rounded-full">
                  <BookOpen className="h-6 w-6 text-slate-300" />
                </div>
                <p className="text-sm text-muted-foreground font-medium mb-4">No subjects added yet.</p>
                <Link href="/subjects/add">
                  <Button size="sm" className="rounded-full shadow-md">Add First Subject</Button>
                </Link>
              </div>
            ) : (
              safeSubjects.slice(0, 4).map(subject => {
                const progress = (subject.completed_topics / subject.total_topics) * 100 || 0;
                return (
                  <div key={subject.id} className="flex flex-col gap-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold text-slate-700 truncate max-w-[150px]">{subject.name}</span>
                      <span className="text-[10px] font-black text-primary bg-primary/5 px-2 py-0.5 rounded-full">
                        {Math.round(progress)}%
                      </span>
                    </div>
                    <Progress value={progress} className="h-1.5" />
                  </div>
                );
              })
            )}
            {safeSubjects.length > 0 && (
              <Link href="/progress" className="mt-2">
                <Button variant="outline" size="sm" className="w-full rounded-xl border-slate-200 hover:bg-slate-50 group font-bold">
                  Analyze Full Progress 
                  <ChevronRight className="h-4 w-4 ml-1 group-hover:translate-x-0.5 transition-transform" />
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
