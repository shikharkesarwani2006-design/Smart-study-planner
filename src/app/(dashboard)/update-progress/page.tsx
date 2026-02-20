"use client";

import { useState, useEffect } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase, updateDocumentNonBlocking } from "@/firebase";
import { collection, doc, serverTimestamp, getDoc } from "firebase/firestore";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Save, BookOpen, Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function UpdateProgressPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const subjectsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, "users", user.uid, "subjects");
  }, [firestore, user]);

  const { data: subjects, isLoading } = useCollection(subjectsQuery);

  const handleUpdate = async (subjectId: string, totalTopics: number, newValue: string, oldCompleted: number) => {
    if (!user || !firestore) return;
    
    const val = parseInt(newValue);
    if (isNaN(val) || val < 0 || val > totalTopics) {
      toast({
        variant: "destructive",
        title: "Invalid Input",
        description: `Please enter a value between 0 and ${totalTopics}.`,
      });
      return;
    }

    setUpdatingId(subjectId);
    
    const diff = val - oldCompleted;
    const subjectRef = doc(firestore, "users", user.uid, "subjects", subjectId);
    
    // Update Subject Progress
    updateDocumentNonBlocking(subjectRef, {
      completed_topics: val,
      last_update: serverTimestamp()
    });

    // Update XP and Leveling Logic
    if (diff > 0) {
      try {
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

          updateDocumentNonBlocking(statsRef, {
            xp: totalXP,
            level: currentLevel,
            lastActive: serverTimestamp()
          });

          toast({
            title: "Progress Logged!",
            description: `Gained ${gainedXP} XP. You are now Level ${currentLevel}!`,
          });
        }
      } catch (error) {
        // Silent fail for stats, primary goal is progress
      }
    } else {
      toast({
        title: "Progress Adjusted",
        description: "Your subject progress has been updated.",
      });
    }
    
    setUpdatingId(null);
  };

  if (isLoading) {
    return (
      <div className="p-8 flex flex-col gap-6">
        <div className="h-10 w-64 bg-slate-200 animate-pulse rounded-md" />
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-slate-100 animate-pulse rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-black font-headline tracking-tight text-slate-900 dark:text-slate-50">Log Milestones</h1>
        <p className="text-muted-foreground text-lg font-medium">
          Awarding 10 XP per topic completed. Reach level benchmarks for academic rank.
        </p>
      </div>

      {subjects && subjects.length > 0 ? (
        <div className="grid gap-4">
          {subjects.map((subject) => (
            <SubjectUpdateCard 
              key={subject.id} 
              subject={subject} 
              onUpdate={handleUpdate} 
              isUpdating={updatingId === subject.id}
            />
          ))}
        </div>
      ) : (
        <Card className="border-dashed border-2 py-12 text-center bg-slate-50/50 dark:bg-slate-900/50">
          <CardContent className="flex flex-col items-center gap-4">
            <BookOpen className="h-12 w-12 text-muted-foreground opacity-20" />
            <div className="space-y-1">
              <p className="font-bold text-slate-800 dark:text-slate-200">No subjects found</p>
              <p className="text-sm text-muted-foreground">Add some subjects first to track your progress.</p>
            </div>
            <Button asChild variant="outline" className="rounded-xl">
              <a href="/subjects/add">Add Subject</a>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function SubjectUpdateCard({ subject, onUpdate, isUpdating }: { 
  subject: any, 
  onUpdate: (id: string, total: number, val: string, old: number) => void,
  isUpdating: boolean
}) {
  const [inputValue, setInputValue] = useState(subject.completed_topics?.toString() || "0");

  useEffect(() => {
    setInputValue(subject.completed_topics?.toString() || "0");
  }, [subject.completed_topics]);

  return (
    <Card className="overflow-hidden border-none shadow-sm hover:shadow-md transition-all duration-300 bg-white dark:bg-slate-900">
      <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <h3 className="text-xl font-black font-headline text-slate-900 dark:text-slate-50 tracking-tight">{subject.name}</h3>
          <p className="text-xs text-muted-foreground font-black uppercase tracking-widest opacity-70">
            Current: {subject.completed_topics} / {subject.total_topics} Topics
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="grid gap-1.5 w-24 relative">
            <Label htmlFor={`input-${subject.id}`} className="sr-only">Completed Topics</Label>
            <Input
              id={`input-${subject.id}`}
              type="number"
              min="0"
              max={subject.total_topics}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="font-black text-center h-11 rounded-xl bg-slate-50 dark:bg-slate-800 border-none shadow-inner"
            />
          </div>
          <Button 
            onClick={() => onUpdate(subject.id, subject.total_topics, inputValue, subject.completed_topics || 0)}
            disabled={isUpdating || inputValue === subject.completed_topics?.toString()}
            size="lg"
            className="rounded-xl px-6 font-black shadow-lg shadow-primary/20"
          >
            {isUpdating ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <Star className="h-4 w-4 mr-2" />
                Log XP
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
