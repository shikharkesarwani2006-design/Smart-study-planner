"use client";

import { useState, useEffect } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase, updateDocumentNonBlocking } from "@/firebase";
import { collection, doc, serverTimestamp, getDoc } from "firebase/firestore";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, Save, BookOpen, Star, Cpu, ChevronRight, Zap, Calendar } from "lucide-react";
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

  const handleUpdate = async (subjectId: string, totalTopics: number, newValue: string, oldCompleted: number, newDate: string) => {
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
    
    // Update Subject
    updateDocumentNonBlocking(subjectRef, {
      completed_topics: val,
      exam_date: newDate,
      last_update: serverTimestamp()
    });

    // Update XP and Stats
    if (diff > 0) {
      try {
        const statsRef = doc(firestore, "users", user.uid, "stats", "main");
        const statsSnap = await getDoc(statsRef);
        
        if (statsSnap.exists()) {
          const currentStats = statsSnap.data();
          
          // Logic: 10 XP per topic + 50 XP bonus for completion
          let gainedXP = diff * 10;
          if (val === totalTopics && oldCompleted < totalTopics) {
            gainedXP += 50;
          }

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
            title: "Progress Saved",
            description: `+${gainedXP} XP earned. ${totalXP >= 0 ? `Current Level: ${currentLevel}` : ''}`,
          });
        }
      } catch (error) {
        // Silent error
      }
    } else {
      toast({
        title: "Settings Updated",
        description: "Your completion and exam date have been adjusted.",
      });
    }
    
    setUpdatingId(null);
  };

  if (isLoading) {
    return (
      <div className="p-12 flex flex-col gap-8 max-w-3xl mx-auto">
        <div className="h-10 w-48 bg-white/5 animate-pulse rounded-full" />
        <div className="space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-white/5 animate-pulse rounded-[24px]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto flex flex-col gap-12">
      <div className="space-y-3">
        <Badge variant="outline" className="px-4 py-1 text-[10px] uppercase tracking-widest font-black border-primary/20 bg-primary/5 text-primary rounded-full">
          Progress Log
        </Badge>
        <h1 className="text-4xl md:text-5xl font-black font-headline tracking-tighter text-white">Update Your Progress</h1>
        <p className="text-muted-foreground/60 text-lg font-medium max-w-2xl">
          Log topics completed and refine your exam schedule to earn XP and stay on track.
        </p>
      </div>

      {subjects && subjects.length > 0 ? (
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2 text-[10px] font-black uppercase text-primary tracking-widest opacity-40">
            <Zap className="h-4 w-4" />
            Active Subjects
          </div>
          <div className="grid gap-8">
            {subjects.map((subject) => (
              <SubjectUpdateCard 
                key={subject.id} 
                subject={subject} 
                onUpdate={handleUpdate} 
                isUpdating={updatingId === subject.id}
              />
            ))}
          </div>
        </div>
      ) : (
        <Card className="p-20 flex flex-col items-center justify-center text-center border-white/5 bg-white/[0.02] backdrop-blur-3xl rounded-[40px] border-dashed">
          <BookOpen className="h-20 w-20 text-white/5 mb-8" />
          <h3 className="text-2xl font-black text-white mb-3">No Subjects Tracked</h3>
          <p className="text-muted-foreground/60 max-w-sm mb-10 font-medium leading-relaxed">
            You haven't added any subjects yet. Add your first subject to start tracking your progress.
          </p>
          <Button asChild size="lg" className="rounded-2xl h-14 px-8 shadow-2xl group">
            <a href="/subjects/add">
              Add a Subject
              <ChevronRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-all" />
            </a>
          </Button>
        </Card>
      )}
    </div>
  );
}

function SubjectUpdateCard({ subject, onUpdate, isUpdating }: { 
  subject: any, 
  onUpdate: (id: string, total: number, val: string, old: number, date: string) => void,
  isUpdating: boolean
}) {
  const [inputValue, setInputValue] = useState(subject.completed_topics?.toString() || "0");
  const [dateValue, setDateValue] = useState(subject.exam_date || "");

  useEffect(() => {
    setInputValue(subject.completed_topics?.toString() || "0");
    setDateValue(subject.exam_date || "");
  }, [subject.completed_topics, subject.exam_date]);

  const hasChanges = inputValue !== subject.completed_topics?.toString() || dateValue !== subject.exam_date;

  return (
    <Card className="group overflow-hidden border-white/5 bg-white/[0.02] backdrop-blur-3xl rounded-[32px] hover:border-white/10 transition-all duration-500 hover:-translate-y-1 shadow-2xl">
      <CardContent className="p-8 md:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-10">
        <div className="space-y-4">
          <h3 className="text-3xl font-black text-white tracking-tighter group-hover:text-primary transition-colors">{subject.name}</h3>
          <div className="flex flex-wrap gap-4">
            <Badge variant="secondary" className="bg-white/5 text-[9px] font-black uppercase tracking-widest px-3 py-1 border-none rounded-lg">
              Topics: {subject.completed_topics} / {subject.total_topics}
            </Badge>
            <Badge variant="outline" className="border-white/5 text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-lg text-white/40">
              Exam: {subject.exam_date}
            </Badge>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-end sm:items-center gap-8 bg-black/20 p-6 rounded-[24px] border border-white/5">
          <div className="space-y-2 w-full sm:w-auto">
            <Label htmlFor={`date-${subject.id}`} className="text-[9px] font-black uppercase tracking-widest text-white/20 block ml-1">Exam Date</Label>
            <div className="relative group/input">
              <Input
                id={`date-${subject.id}`}
                type="date"
                value={dateValue}
                onChange={(e) => setDateValue(e.target.value)}
                className="h-14 rounded-xl bg-black/40 border-white/10 text-sm text-white focus:ring-primary shadow-2xl pl-10 pr-4"
              />
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/20 group-focus-within/input:text-primary transition-colors" />
            </div>
          </div>

          <div className="space-y-2 w-full sm:w-auto">
            <Label htmlFor={`input-${subject.id}`} className="text-[9px] font-black uppercase tracking-widest text-white/20 block ml-1">Completed Topics</Label>
            <div className="w-full sm:w-32 relative group/input">
              <Input
                id={`input-${subject.id}`}
                type="number"
                min="0"
                max={subject.total_topics}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="font-black text-center h-14 rounded-xl bg-black/40 border-white/10 text-xl text-white group-hover/input:border-primary/40 transition-all focus:ring-primary shadow-2xl"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[8px] font-black text-white/20 uppercase tracking-widest pointer-events-none">Topics</span>
            </div>
          </div>

          <Button 
            onClick={() => onUpdate(subject.id, subject.total_topics, inputValue, subject.completed_topics || 0, dateValue)}
            disabled={isUpdating || !hasChanges}
            size="lg"
            className="h-14 rounded-xl px-8 font-black shadow-[0_15px_30px_-5px_rgba(14,165,233,0.3)] hover:scale-105 transition-all w-full sm:w-auto"
          >
            {isUpdating ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <Star className="h-4 w-4 mr-2" />
                Update
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
