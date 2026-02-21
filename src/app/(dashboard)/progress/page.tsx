"use client";

import { useState } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, doc, updateDoc, serverTimestamp, getDoc } from "firebase/firestore";
import { calculateDaysLeft, calculateStress, calculateRisk } from "@/lib/db";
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
  History,
  Cpu,
  Orbit,
  AlertTriangle,
  ShieldAlert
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
      const oldCompleted = subject.completed_topics || 0;
      const diff = newCompleted - oldCompleted;

      await updateDoc(subjectRef, {
        completed_topics: newCompleted,
        last_update: serverTimestamp()
      });

      // XP and Level Calculation
      if (diff > 0) {
        const statsRef = doc(firestore, "users", user.uid, "stats", "main");
        const statsSnap = await getDoc(statsRef);
        
        if (statsSnap.exists()) {
          const currentStats = statsSnap.data();
          
          // Logic: 10 XP per topic + 50 XP bonus for completing subject
          let gainedXP = diff * 10;
          if (newCompleted === subject.total_topics && oldCompleted < subject.total_topics) {
            gainedXP += 50; // Completion bonus
          }

          let totalXP = (currentStats.xp || 0) + gainedXP;
          let currentLevel = currentStats.level || 1;
          
          // Level up every 100 XP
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
            title: `Progress Saved`,
            description: `+${gainedXP} XP earned. ${totalXP >= 0 ? `Level ${currentLevel}` : ''}` 
          });
        }
      } else {
        toast({ title: "Progress updated." });
      }

      setEditingId(null);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    }
  };

  const getProgressColor = (percent: number) => {
    if (percent >= 70) return "bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]";
    if (percent >= 40) return "bg-primary shadow-[0_0_15px_rgba(14,165,233,0.5)]";
    return "bg-destructive shadow-[0_0_15_rgba(239,68,68,0.5)]";
  };

  const getDifficultyBadge = (diff: number) => {
    const labels = ["Very Easy", "Easy", "Moderate", "Hard", "Very Hard"];
    const colors = [
      "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
      "text-blue-400 bg-blue-500/10 border-blue-500/20",
      "text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
      "text-orange-400 bg-orange-500/10 border-orange-500/20",
      "text-red-400 bg-red-500/10 border-red-500/20"
    ];
    return (
      <Badge variant="outline" className={cn("px-4 py-1 font-black tracking-widest text-[9px] uppercase rounded-full", colors[diff-1])}>
        {labels[diff-1]}
      </Badge>
    );
  };

  const getRiskBadge = (risk: string) => {
    const variants: Record<string, string> = {
      High: "bg-destructive/10 text-destructive border-destructive/20 shadow-[0_0_20px_rgba(239,68,68,0.2)]",
      Moderate: "bg-orange-500/10 text-orange-500 border-orange-500/20 shadow-[0_0_20px_rgba(249,115,22,0.2)]",
      Low: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.2)]"
    };
    
    return (
      <Badge variant="outline" className={cn("px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-xl border flex items-center gap-2", variants[risk])}>
        <AlertTriangle className="h-3 w-3" />
        {risk} Risk
      </Badge>
    );
  };

  if (isLoading) return (
    <div className="p-12 space-y-8 max-w-5xl mx-auto">
      <div className="h-10 w-48 bg-white/5 animate-pulse rounded-full" />
      <div className="space-y-8">
        {[1, 2, 3].map(i => <div key={i} className="h-64 bg-white/5 animate-pulse rounded-[40px]" />)}
      </div>
    </div>
  );

  const safeSubjects = subjects || [];

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto flex flex-col gap-12">
      <div className="space-y-3">
        <Badge variant="outline" className="px-4 py-1 text-[10px] uppercase tracking-widest font-black border-primary/20 bg-primary/5 text-primary rounded-full">
          Mastery Overview
        </Badge>
        <h1 className="text-4xl md:text-5xl font-black font-headline tracking-tighter text-white">Subject Progress</h1>
        <p className="text-muted-foreground/60 text-lg font-medium max-w-2xl">
          Track your progress and exam risk level for each subject.
        </p>
      </div>

      <div className="grid gap-10">
        {safeSubjects.length === 0 ? (
          <Card className="p-24 flex flex-col items-center justify-center text-center border-white/5 bg-white/[0.02] backdrop-blur-3xl rounded-[48px] border-dashed">
            <Orbit className="h-24 w-24 text-white/5 mb-8 animate-spin-slow" />
            <h3 className="text-3xl font-black text-white mb-3">No Subjects Tracked</h3>
            <p className="text-muted-foreground/60 max-w-sm mb-10 font-medium leading-relaxed">
              You haven't added any subjects yet. Add your first subject to start tracking your progress.
            </p>
            <Button asChild size="lg" className="rounded-2xl h-16 px-10 shadow-2xl group">
              <a href="/subjects/add">
                Add Subject
                <Cpu className="ml-2 h-5 w-5 group-hover:rotate-12 transition-all" />
              </a>
            </Button>
          </Card>
        ) : (
          safeSubjects.map((subject) => {
            const progress = (subject.completed_topics / subject.total_topics) * 100 || 0;
            const daysLeft = calculateDaysLeft(subject.exam_date);
            const stress = calculateStress(subject);
            const risk = calculateRisk(subject);
            
            return (
              <Card key={subject.id} className="group overflow-hidden border-white/5 bg-white/[0.02] backdrop-blur-3xl rounded-[40px] hover:border-white/10 transition-all duration-700 hover:shadow-[0_0_60px_rgba(0,0,0,0.5)]">
                <div className="flex flex-col lg:flex-row">
                  {/* Progress Info */}
                  <div className="p-10 md:p-12 flex-1 space-y-12">
                    <div className="flex flex-wrap justify-between items-start gap-8">
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center gap-5">
                          <h3 className="text-4xl font-black text-white tracking-tighter group-hover:text-primary transition-colors">
                            {subject.name}
                          </h3>
                          <div className="flex items-center gap-3">
                            {getDifficultyBadge(subject.difficulty)}
                            {getRiskBadge(risk)}
                          </div>
                        </div>
                        <div className="flex items-center gap-8 text-[10px] font-black uppercase tracking-widest text-white/30">
                          <span className="flex items-center gap-2.5">
                            <Layers className="h-4 w-4" />
                            {subject.total_topics} Total Topics
                          </span>
                          <span className="flex items-center gap-2.5">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            {subject.completed_topics || 0} Completed
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex flex-col items-end">
                        <span className="text-[9px] font-black uppercase text-white/20 tracking-widest mb-2">Remaining Time</span>
                        <Badge 
                          variant={daysLeft < 7 ? "destructive" : "secondary"} 
                          className="h-10 px-5 text-[10px] font-black uppercase tracking-widest border-none shadow-2xl rounded-xl"
                        >
                          <Clock className="h-4 w-4 mr-3" />
                          {daysLeft} Days Left
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex justify-between items-end px-1">
                        <div className="flex items-center gap-3">
                          <TrendingUp className="h-5 w-5 text-primary animate-pulse" />
                          <span className="text-[10px] font-black uppercase tracking-widest text-white/20">Completion Status</span>
                        </div>
                        <span className="text-5xl font-black text-white tabular-nums tracking-tighter">
                          {Math.round(progress)}<span className="text-xl text-white/20 ml-1">%</span>
                        </span>
                      </div>
                      <div className="relative h-5 w-full bg-white/5 rounded-full overflow-hidden p-1 border border-white/5">
                        <div 
                          className={cn("h-full rounded-full transition-all duration-1000 ease-out", getProgressColor(progress))}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Update Panel */}
                  <div className="bg-black/40 backdrop-blur-2xl border-t lg:border-t-0 lg:border-l border-white/5 p-10 md:p-12 lg:w-[380px] flex flex-col justify-center gap-10">
                    {editingId === subject.id ? (
                      <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
                        <div className="space-y-2">
                          <Label className="text-[9px] font-black uppercase tracking-widest text-white/30 block text-center">Update Topics</Label>
                          <div className="relative">
                            <Input 
                              type="number" 
                              className="bg-black/60 border-white/10 text-white font-black text-center text-2xl h-16 rounded-2xl focus-visible:ring-primary shadow-2xl"
                              value={editValue} 
                              min={0}
                              max={subject.total_topics}
                              onChange={(e) => setEditValue(parseInt(e.target.value) || 0)} 
                            />
                            <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[9px] font-black text-white/20 uppercase tracking-widest">Topics</span>
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <Button className="flex-1 h-14 rounded-2xl font-black shadow-primary/20" onClick={() => handleUpdate(subject)}>
                            <Save className="h-4 w-4 mr-2" />
                            Save
                          </Button>
                          <Button variant="outline" size="icon" className="h-14 w-14 rounded-2xl border-white/10 hover:bg-white/5" onClick={() => setEditingId(null)}>
                            <X className="h-6 w-6" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-10">
                        <div className="flex justify-between items-center px-2">
                          <div className="flex flex-col">
                            <span className="text-[9px] font-black uppercase text-white/20 tracking-widest">Stress Level</span>
                            <div className="flex items-center gap-3 mt-1.5">
                              <Thermometer className={cn("h-5 w-5", stress > 10 ? "text-destructive shadow-[0_0_15px_rgba(239,68,68,0.5)]" : stress > 4 ? "text-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.5)]" : "text-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]")} />
                              <span className="text-3xl font-black text-white tabular-nums tracking-tighter">{stress.toFixed(1)}</span>
                            </div>
                          </div>
                          <div className="flex flex-col items-end">
                             <span className="text-[9px] font-black uppercase text-white/20 tracking-widest">Risk Predictor</span>
                             <span className={cn(
                               "text-xl font-black tracking-tighter mt-1",
                               risk === "High" ? "text-destructive" : risk === "Moderate" ? "text-orange-500" : "text-emerald-500"
                             )}>{risk}</span>
                          </div>
                        </div>
                        
                        <Button 
                          className="w-full h-16 rounded-[24px] bg-white/5 text-white border-white/10 hover:border-primary hover:bg-primary/5 transition-all group/btn flex items-center justify-between px-8 shadow-2xl"
                          onClick={() => {
                            setEditingId(subject.id!);
                            setEditValue(subject.completed_topics || 0);
                          }}
                        >
                          <div className="flex items-center gap-4">
                            <Edit2 className="h-5 w-5 text-primary group-hover/btn:rotate-12 transition-all" />
                            <span className="font-black uppercase tracking-widest text-[11px]">Update Progress</span>
                          </div>
                          <TrendingUp className="h-4 w-4 opacity-20 group-hover/btn:translate-x-1 group-hover/btn:-translate-y-1 transition-all" />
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
