"use client";

import { useState } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, doc, updateDoc, serverTimestamp, getDoc } from "firebase/firestore";
import { calculateDaysLeft, calculateStress } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Calendar, 
  AlertCircle, 
  CheckCircle2, 
  Thermometer, 
  Edit2,
  Save,
  X,
  Layers,
  Clock,
  TrendingUp,
  History
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function ProgressPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<number>(0);
  const { toast } = useToast();

  const subjectsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, "users", user.uid, "subjects");
  }, [firestore, user]);

  const { data: subjects, isLoading } = useCollection(subjectsQuery);

  const handleUpdate = async (subject: any) => {
    if (!user || !firestore || !subject.id) return;
    try {
      const subjectRef = doc(firestore, "users", user.uid, "subjects", subject.id);
      const newCompleted = Math.min(Math.max(0, editValue), subject.total_topics);
      const diff = newCompleted - (subject.completed_topics || 0);

      await updateDoc(subjectRef, {
        completed_topics: newCompleted,
        last_update: serverTimestamp()
      });

      // Update XP and Level logic (Consistent with XP system)
      if (diff > 0) {
        const statsRef = doc(firestore, "users", user.uid, "stats", "main");
        const statsSnap = await getDoc(statsRef);
        
        if (statsSnap.exists()) {
          const currentStats = statsSnap.data();
          const gainedXP = diff * 10;
          let totalXP = (currentStats.xp || 0) + gainedXP;
          let currentLevel = currentStats.level || 1;
          
          while (totalXP >= 100) {
            totalXP -= 100;
            currentLevel += 1;
          }

          await updateDoc(statsRef, {
            xp: totalXP,
            level: currentLevel,
            lastActive: serverTimestamp()
          });

          toast({ 
            title: `Milestone Logged!`,
            description: `You earned ${gainedXP} XP. You are now Level ${currentLevel}.` 
          });
        }
      } else {
        toast({ title: "Progress adjusted." });
      }

      setEditingId(null);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Update Failed", description: error.message });
    }
  };

  const getProgressColor = (percent: number) => {
    if (percent >= 70) return "bg-emerald-500";
    if (percent >= 40) return "bg-amber-500";
    return "bg-destructive";
  };

  const getDifficultyBadge = (diff: number) => {
    const labels = ["Beginner", "Intermediate", "Challenging", "Advanced", "Expert"];
    const colors = [
      "bg-emerald-50 text-emerald-700 border-emerald-100",
      "bg-blue-50 text-blue-700 border-blue-100",
      "bg-indigo-50 text-indigo-700 border-indigo-100",
      "bg-orange-50 text-orange-700 border-orange-100",
      "bg-red-50 text-red-700 border-red-100"
    ];
    return (
      <Badge variant="outline" className={cn("px-2.5 py-0.5 font-bold tracking-tight text-[10px] uppercase", colors[diff-1])}>
        {labels[diff-1]} ({diff})
      </Badge>
    );
  };

  if (isLoading) return (
    <div className="p-8 space-y-6 max-w-5xl mx-auto">
      <div className="h-10 w-64 bg-slate-200 animate-pulse rounded-xl" />
      <div className="grid gap-6">
        {[1, 2, 3].map(i => <div key={i} className="h-48 bg-slate-100 animate-pulse rounded-3xl" />)}
      </div>
    </div>
  );

  const safeSubjects = subjects || [];

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto flex flex-col gap-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col gap-3">
        <Badge variant="outline" className="w-fit px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-black border-primary/20 bg-primary/5 text-primary">
          Strategic Monitoring
        </Badge>
        <h1 className="text-4xl md:text-5xl font-black font-headline tracking-tighter text-slate-900 dark:text-slate-50">Subject Mastery</h1>
        <p className="text-muted-foreground text-lg font-medium leading-relaxed max-w-2xl">
          Visualizing preparation velocity across your entire academic portfolio.
        </p>
      </div>

      <div className="grid gap-8">
        {safeSubjects.length === 0 ? (
          <Card className="bg-slate-50 dark:bg-slate-900/40 border-dashed border-2 flex flex-col items-center justify-center py-24 text-center">
            <div className="p-6 bg-white dark:bg-slate-800 rounded-full shadow-xl mb-6 text-slate-300">
              <History className="h-12 w-12" />
            </div>
            <h3 className="text-2xl font-black font-headline mb-2 text-slate-800 dark:text-slate-200">Workspace Vacant</h3>
            <p className="text-muted-foreground max-w-xs mb-8 font-medium">
              Initialize your academic tracker by registering your first subject module.
            </p>
            <Button asChild size="lg" className="rounded-2xl px-8 font-black shadow-lg shadow-primary/20">
              <a href="/subjects/add">Register Subject</a>
            </Button>
          </Card>
        ) : (
          safeSubjects.map((subject) => {
            const progress = (subject.completed_topics / subject.total_topics) * 100 || 0;
            const daysLeft = calculateDaysLeft(subject.exam_date);
            const stress = calculateStress(subject);
            
            return (
              <Card key={subject.id} className="group overflow-hidden border-none shadow-xl bg-white dark:bg-slate-900 hover:shadow-2xl transition-all duration-500">
                <div className="flex flex-col lg:flex-row">
                  {/* Subject Details & Progress */}
                  <div className="p-8 flex-1 space-y-8">
                    <div className="flex flex-wrap justify-between items-start gap-6">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="text-3xl font-black font-headline text-slate-900 dark:text-slate-50 tracking-tighter">
                            {subject.name}
                          </h3>
                          {getDifficultyBadge(subject.difficulty)}
                        </div>
                        <div className="flex items-center gap-5 text-[11px] font-black uppercase tracking-widest text-muted-foreground">
                          <span className="flex items-center gap-2">
                            <Layers className="h-4 w-4 text-slate-400" />
                            {subject.total_topics} Topics Total
                          </span>
                          <span className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            {subject.completed_topics || 0} Resolved
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="flex flex-col items-end">
                          <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest opacity-60">Timeline</span>
                          <Badge 
                            variant={daysLeft < 7 ? "destructive" : "secondary"} 
                            className="h-8 px-4 text-xs font-black uppercase tracking-widest border-none shadow-sm"
                          >
                            <Clock className="h-3.5 w-3.5 mr-2" />
                            {daysLeft} Days Out
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="h-4 w-4 text-primary" />
                          <span className="text-[11px] font-black uppercase tracking-[0.2em] text-muted-foreground">Preparation Depth</span>
                        </div>
                        <span className="text-3xl font-black text-slate-900 dark:text-slate-50 tabular-nums tracking-tighter">
                          {Math.round(progress)}%
                        </span>
                      </div>
                      <Progress 
                        value={progress} 
                        className="h-4 bg-slate-100 dark:bg-slate-800 shadow-inner" 
                        indicatorClassName={cn("transition-all duration-1000 ease-out", getProgressColor(progress))}
                      />
                    </div>
                  </div>

                  {/* Actions & Analytics */}
                  <div className="bg-slate-50/50 dark:bg-slate-800/40 border-t lg:border-t-0 lg:border-l border-slate-100 dark:border-slate-800 p-8 lg:w-80 flex flex-col justify-center gap-6">
                    {editingId === subject.id ? (
                      <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block text-center">Adjust Topics Resolved</Label>
                        <div className="flex flex-col gap-3">
                          <div className="relative">
                            <Input 
                              type="number" 
                              className="bg-white dark:bg-slate-900 font-black text-center text-xl h-14 rounded-2xl border-none shadow-inner"
                              value={editValue} 
                              min={0}
                              max={subject.total_topics}
                              onChange={(e) => setEditValue(parseInt(e.target.value) || 0)} 
                            />
                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-muted-foreground uppercase">Topics</span>
                          </div>
                          <div className="flex gap-2">
                            <Button className="flex-1 h-12 rounded-xl font-black shadow-lg shadow-primary/20" onClick={() => handleUpdate(subject)}>
                              <Save className="h-4 w-4 mr-2" />
                              Commit
                            </Button>
                            <Button variant="outline" size="icon" className="h-12 w-12 rounded-xl" onClick={() => setEditingId(null)}>
                              <X className="h-5 w-5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <div className="flex justify-between items-center px-2">
                          <div className="flex flex-col">
                            <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Stress Pulse</span>
                            <div className="flex items-center gap-2 mt-1">
                              <Thermometer className={cn("h-4 w-4", stress > 10 ? "text-destructive" : stress > 4 ? "text-orange-500" : "text-emerald-500")} />
                              <span className="text-xl font-black text-slate-900 dark:text-slate-50 tabular-nums">{stress.toFixed(1)}</span>
                            </div>
                          </div>
                          <Badge variant="outline" className="border-none bg-slate-100 dark:bg-slate-800 text-[10px] font-black uppercase tracking-tighter">
                            URGENCY {((subject.difficulty / Math.max(daysLeft, 1))).toFixed(2)}
                          </Badge>
                        </div>
                        
                        <Button 
                          className="w-full h-14 rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-2 border-slate-200 dark:border-slate-800 hover:border-primary hover:bg-primary/5 dark:hover:bg-primary/5 transition-all group/btn flex items-center justify-between px-6"
                          onClick={() => {
                            setEditingId(subject.id!);
                            setEditValue(subject.completed_topics || 0);
                          }}
                        >
                          <div className="flex items-center gap-3">
                            <Edit2 className="h-5 w-5 text-primary group-hover/btn:scale-110 transition-transform" />
                            <span className="font-black uppercase tracking-widest text-xs">Log Progress</span>
                          </div>
                          <TrendingUp className="h-4 w-4 opacity-30" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
