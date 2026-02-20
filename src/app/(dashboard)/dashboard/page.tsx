"use client";

import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from "@/firebase";
import { collection, doc } from "firebase/firestore";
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
  BookOpen
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { calculateDaysLeft, calculateStress } from "@/lib/db";

export default function DashboardPage() {
  const { user } = useUser();
  const firestore = useFirestore();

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

  if (subjectsLoading || statsLoading) return (
    <div className="p-8 flex flex-col gap-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 rounded-xl bg-slate-200 animate-pulse" />
        ))}
      </div>
    </div>
  );

  const safeSubjects = subjects || [];
  const totalTopics = safeSubjects.reduce((acc, s) => acc + s.total_topics, 0);
  const completedTopics = safeSubjects.reduce((acc, s) => acc + s.completed_topics, 0);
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
        <h1 className="text-3xl font-bold font-headline">Welcome, Scholar</h1>
        <p className="text-muted-foreground">Here's your exam preparation overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Overall Progress</CardTitle>
            <TrendingUp className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overallProgress.toFixed(1)}%</div>
            <Progress value={overallProgress} className="h-2 mt-2" />
          </CardContent>
        </Card>
        <Card className="shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
            <Flame className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.streak || 0} Days</div>
            <p className="text-xs text-muted-foreground mt-1">Keep it going!</p>
          </CardContent>
        </Card>
        <Card className="shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Level & XP</CardTitle>
            <Trophy className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Level {stats?.level || 1}</div>
            <div className="text-xs text-muted-foreground mt-1">{stats?.xp || 0} / 100 XP to next level</div>
            <Progress value={stats?.xp || 0} className="h-2 mt-2" />
          </CardContent>
        </Card>
        <Card className="shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Subjects</CardTitle>
            <BookOpen className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{safeSubjects.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Total active subjects</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 shadow-sm border-primary/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-headline">
              <Zap className="h-5 w-5 text-primary" />
              Quick Action Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-3">
            <div className="p-4 rounded-xl border bg-slate-50 flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase text-muted-foreground">Weakest Subject</span>
              <span className="font-bold text-lg">{weakestSubject?.name || "None"}</span>
              <div className="text-xs flex items-center gap-1 text-destructive font-medium">
                <AlertTriangle className="h-3 w-3" />
                Needs Focus
              </div>
            </div>
            <div className="p-4 rounded-xl border bg-slate-50 flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase text-muted-foreground">Highest Stress</span>
              <span className="font-bold text-lg">{highestStressSubject?.name || "None"}</span>
              <div className="text-xs text-primary font-medium">Stress Score: {highestStressSubject ? calculateStress(highestStressSubject).toFixed(1) : 0}</div>
            </div>
            <div className="p-4 rounded-xl border bg-slate-50 flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase text-muted-foreground">Closest Exam</span>
              <span className="font-bold text-lg">{closestExamSubject?.name || "None"}</span>
              <div className="text-xs flex items-center gap-1 text-secondary font-medium">
                <Calendar className="h-3 w-3" />
                {closestExamSubject ? `${calculateDaysLeft(closestExamSubject.exam_date)} days left` : "Ready"}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="font-headline">Recent Progress</CardTitle>
            <CardDescription>Keep tracking your goals</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {safeSubjects.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-sm text-muted-foreground mb-4">No subjects added yet.</p>
                <Link href="/subjects/add">
                  <Button size="sm">Add First Subject</Button>
                </Link>
              </div>
            ) : (
              safeSubjects.slice(0, 3).map(subject => (
                <div key={subject.id} className="flex flex-col gap-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{subject.name}</span>
                    <span className="text-muted-foreground">{Math.round((subject.completed_topics / subject.total_topics) * 100)}%</span>
                  </div>
                  <Progress value={(subject.completed_topics / subject.total_topics) * 100} className="h-1.5" />
                </div>
              ))
            )}
            {safeSubjects.length > 0 && (
              <Link href="/progress">
                <Button variant="ghost" size="sm" className="w-full mt-2">
                  View All Progress <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
