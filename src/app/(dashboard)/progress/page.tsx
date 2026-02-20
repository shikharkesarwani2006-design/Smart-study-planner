"use client";

import { useState } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, doc, updateDoc, serverTimestamp, getDoc } from "firebase/firestore";
import { calculateDaysLeft, calculateStress } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  Clock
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

      // Update XP and Level
      if (diff > 0) {
        const statsRef = doc(firestore, "users", user.uid, "stats", "main");
        const statsSnap = await getDoc(statsRef);
        
        if (statsSnap.exists()) {
          const currentStats = statsSnap.data();
          const gainedXP = diff * 10;
          
          let totalXP = (currentStats.xp || 0) + gainedXP;
          let currentLevel = currentStats.level || 1;
          
          // Level up logic (100 XP per level)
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
            title: `Progress Logged!`,
            description: `You earned ${gainedXP} XP. Current Level: ${currentLevel}` 
          });
        }
      } else {
        toast({ title: "Progress updated!" });
      }

      setEditingId(null);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    }
  };

  const getProgressColor = (percent: number) => {
    if (percent >= 70) return "bg-green-500";
    if (percent >= 40) return "bg-yellow-500";
    return "bg-red-500";
  };

  const getDifficultyColor = (diff: number) => {
    if (diff <= 2) return "text-green-600 bg-green-50";
    if (diff <= 3) return "text-blue-600 bg-blue-50";
    return "text-orange-600 bg-orange-50";
  };

  if (isLoading) return (
    <div className="p-8 space-y-4">
      <div className="h-10 w-48 bg-slate-200 animate-pulse rounded-md" />
      <div className="space-y-4">
        {[1, 2, 3].map(i => <div key={i} className="h-32 bg-slate-100 animate-pulse rounded-xl" />)}
      </div>
    </div>
  );

  const safeSubjects = subjects || [];

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-black font-headline tracking-tight">Academic Progress</h1>
        <p className="text-muted-foreground text-lg">Monitor your preparation status and stay ahead of your exam schedule.</p>
      </div>

      <div className="grid gap-6">
        {safeSubjects.length === 0 ? (
          <Card className="bg-slate-50 border-dashed border-2 flex flex-col items-center justify-center py-24 text-center">
            <div className="p-4 bg-white rounded-full shadow-sm mb-4">
              <AlertCircle className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold font-headline mb-2">No subjects tracked yet</h3>
            <p className="text-muted-foreground max-w-xs mb-6">Register your subjects to start monitoring your preparation milestones.</p>
            <Button asChild>
              <a href="/subjects/add">Add Subject</a>
            </Button>
          </Card>
        ) : (
          safeSubjects.map((subject) => {
            const progress = (subject.completed_topics / subject.total_topics) * 100 || 0;
            const daysLeft = calculateDaysLeft(subject.exam_date);
            const stress = calculateStress(subject);
            
            return (
              <Card key={subject.id} className="overflow-hidden border-none shadow-md bg-white hover:shadow-lg transition-all duration-300">
                <div className="flex flex-col md:flex-row">
                  <div className="p-6 flex-1 space-y-6">
                    <div className="flex flex-wrap justify-between items-start gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-2xl font-black font-headline text-slate-900">{subject.name}</h3>
                          <Badge className={getDifficultyColor(subject.difficulty)} variant="secondary">
                            Diff: {subject.difficulty}/5
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground font-medium">
                          <span className="flex items-center gap-1.5">
                            <Layers className="h-4 w-4" />
                            {subject.total_topics} Total Topics
                          </span>
                          <span className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                            {subject.completed_topics || 0} Completed
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <Badge variant={daysLeft < 7 ? "destructive" : "secondary"} className="px-3 py-1 text-xs font-bold uppercase tracking-wider">
                          <Clock className="h-3 w-3 mr-1.5" />
                          {daysLeft} Days Left
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-end">
                        <span className="text-xs font-black uppercase tracking-widest text-muted-foreground">Preparation Progress</span>
                        <span className="text-lg font-black text-slate-900">{Math.round(progress)}%</span>
                      </div>
                      <Progress 
                        value={progress} 
                        className="h-3 bg-slate-100" 
                        indicatorClassName={getProgressColor(progress)}
                      />
                    </div>
                  </div>

                  <div className="bg-slate-50/80 border-t md:border-t-0 md:border-l p-6 md:w-72 flex flex-col justify-center gap-4">
                    {editingId === subject.id ? (
                      <div className="space-y-3">
                        <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Adjust Progress</Label>
                        <div className="flex flex-col gap-2">
                          <Input 
                            type="number" 
                            className="bg-white font-bold"
                            value={editValue} 
                            min={0}
                            max={subject.total_topics}
                            onChange={(e) => setEditValue(parseInt(e.target.value) || 0)} 
                          />
                          <div className="flex gap-2">
                            <Button className="flex-1 shadow-sm" onClick={() => handleUpdate(subject)}>
                              <Save className="h-4 w-4 mr-2" />
                              Save
                            </Button>
                            <Button variant="outline" size="icon" onClick={() => setEditingId(null)}>
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Stress Index</span>
                          <div className="flex items-center gap-2">
                            <Thermometer className={cn("h-4 w-4", stress > 5 ? "text-destructive" : stress > 2 ? "text-orange-500" : "text-green-500")} />
                            <span className="font-bold text-slate-900">{stress.toFixed(1)}</span>
                          </div>
                        </div>
                        <Button 
                          variant="outline" 
                          className="w-full bg-white font-bold hover:bg-primary hover:text-white transition-colors border-slate-200"
                          onClick={() => {
                            setEditingId(subject.id!);
                            setEditValue(subject.completed_topics || 0);
                          }}
                        >
                          <Edit2 className="h-4 w-4 mr-2" />
                          Log Activity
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
