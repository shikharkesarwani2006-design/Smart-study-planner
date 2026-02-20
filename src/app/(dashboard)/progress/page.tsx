"use client";

import { useState } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, doc, updateDoc, Timestamp, getDoc } from "firebase/firestore";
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
  X
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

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
      const newCompleted = Math.min(editValue, subject.total_topics);
      const diff = newCompleted - subject.completed_topics;

      await updateDoc(subjectRef, {
        completed_topics: newCompleted,
        last_update: Timestamp.now()
      });

      if (diff > 0) {
        const statsRef = doc(firestore, "users", user.uid, "stats", "main");
        const statsSnap = await getDoc(statsRef);
        if (statsSnap.exists()) {
          const currentStats = statsSnap.data();
          const gainedXP = diff * 10;
          const totalXP = (currentStats.level - 1) * 100 + currentStats.xp + gainedXP;
          const calculatedLevel = Math.floor(totalXP / 100) + 1;
          const calculatedXP = totalXP % 100;

          await updateDoc(statsRef, {
            xp: calculatedXP,
            level: calculatedLevel,
            last_active: Timestamp.now()
          });
        }
      }

      setEditingId(null);
      toast({ title: "Progress updated!" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    }
  };

  const getProgressColor = (percent: number) => {
    if (percent >= 70) return "bg-green-500";
    if (percent >= 40) return "bg-yellow-500";
    return "bg-red-500";
  };

  const getStressInfo = (stress: number) => {
    if (stress > 5) return { label: "High", color: "text-red-600 bg-red-50 border-red-200" };
    if (stress > 2) return { label: "Moderate", color: "text-orange-600 bg-orange-50 border-orange-200" };
    return { label: "Low", color: "text-green-600 bg-green-50 border-green-200" };
  };

  if (isLoading) return <div className="p-8">Loading subjects...</div>;

  const safeSubjects = subjects || [];

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto flex flex-col gap-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold font-headline">Track Progress</h1>
          <p className="text-muted-foreground">Detailed status of your exam preparation.</p>
        </div>
      </div>

      <div className="grid gap-6">
        {safeSubjects.length === 0 ? (
          <Card className="bg-slate-50 border-dashed border-2 flex flex-col items-center justify-center py-20">
            <AlertCircle className="h-10 w-10 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No subjects found. Start by adding one!</p>
          </Card>
        ) : (
          safeSubjects.map((subject) => {
            const progress = (subject.completed_topics / subject.total_topics) * 100;
            const daysLeft = calculateDaysLeft(subject.exam_date);
            const stress = calculateStress(subject);
            const stressInfo = getStressInfo(stress);

            return (
              <Card key={subject.id} className="overflow-hidden border-primary/5 hover:border-primary/20 transition-all">
                <div className="flex flex-col md:flex-row">
                  <div className="p-6 flex-1">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex flex-col gap-1">
                        <h3 className="text-xl font-bold font-headline">{subject.name}</h3>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {daysLeft} days left
                          </span>
                          <span className="flex items-center gap-1">
                            <CheckCircle2 className="h-4 w-4" />
                            {subject.completed_topics} / {subject.total_topics} topics
                          </span>
                        </div>
                      </div>
                      <Badge variant="outline" className={`px-3 py-1 border ${stressInfo.color} flex items-center gap-1`}>
                        <Thermometer className="h-3 w-3" />
                        {stressInfo.label} Stress
                      </Badge>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm font-medium">
                        <span>Progress</span>
                        <span>{Math.round(progress)}%</span>
                      </div>
                      <Progress value={progress} className="h-3" />
                    </div>
                  </div>

                  <div className="bg-slate-50 border-t md:border-t-0 md:border-l p-6 md:w-64 flex flex-col justify-center items-center gap-4">
                    {editingId === subject.id ? (
                      <div className="flex flex-col gap-2 w-full">
                        <Label className="text-xs">Completed Topics</Label>
                        <div className="flex gap-2">
                          <Input 
                            type="number" 
                            className="bg-white"
                            value={editValue} 
                            onChange={(e) => setEditValue(parseInt(e.target.value) || 0)} 
                          />
                          <Button size="icon" variant="outline" onClick={() => handleUpdate(subject)}>
                            <Save className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => setEditingId(null)}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <Button 
                          variant="secondary" 
                          className="w-full"
                          onClick={() => {
                            setEditingId(subject.id!);
                            setEditValue(subject.completed_topics);
                          }}
                        >
                          <Edit2 className="h-4 w-4 mr-2" />
                          Update
                        </Button>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">Quick Control</p>
                      </>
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
