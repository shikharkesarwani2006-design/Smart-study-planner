"use client";

import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import { calculateStress, calculateDaysLeft } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Zap, 
  AlertTriangle, 
  ShieldCheck, 
  Activity,
  Calendar,
  Layers
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function StressMeterPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const subjectsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, "users", user.uid, "subjects");
  }, [firestore, user]);

  const { data: subjects, isLoading } = useCollection(subjectsQuery);

  if (isLoading) return (
    <div className="p-8 space-y-6">
      <div className="h-10 w-48 bg-slate-200 animate-pulse rounded-md" />
      <div className="grid gap-6">
        {[1, 2, 3].map(i => <div key={i} className="h-40 bg-slate-100 animate-pulse rounded-2xl" />)}
      </div>
    </div>
  );

  const safeSubjects = subjects || [];
  
  const subjectsWithStress = safeSubjects.map(s => {
    const stress = calculateStress(s);
    const daysLeft = calculateDaysLeft(s.exam_date);
    const remainingTopics = (s.total_topics || 0) - (s.completed_topics || 0) + (s.backlog_topics || 0);
    
    let status: "Low" | "Moderate" | "Critical" = "Low";
    let colorClass = "bg-secondary";
    let textClass = "text-secondary";
    let badgeVariant: "secondary" | "default" | "destructive" = "secondary";

    if (stress >= 10) {
      status = "Critical";
      colorClass = "bg-destructive";
      textClass = "text-destructive";
      badgeVariant = "destructive";
    } else if (stress >= 4) {
      status = "Moderate";
      colorClass = "bg-orange-500";
      textClass = "text-orange-500";
      badgeVariant = "default";
    }

    return {
      ...s,
      stress,
      daysLeft,
      remainingTopics,
      status,
      colorClass,
      textClass,
      badgeVariant
    };
  }).sort((a, b) => b.stress - a.stress);

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-black font-headline tracking-tight text-slate-900 dark:text-slate-50">Academic Stress Meter</h1>
        <p className="text-muted-foreground text-lg font-medium">
          Deterministic workload analysis based on topic complexity, volume, and time constraints.
        </p>
      </div>

      {subjectsWithStress.length === 0 ? (
        <Card className="bg-slate-50 dark:bg-slate-900/50 border-dashed border-2 flex flex-col items-center justify-center py-24 text-center">
          <ShieldCheck className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
          <h3 className="text-xl font-bold font-headline mb-2">System Clear</h3>
          <p className="text-muted-foreground max-w-sm mb-6 font-medium">
            No subjects identified. Add subjects to start analyzing your academic pressure.
          </p>
        </Card>
      ) : (
        <div className="grid gap-6">
          <div className="flex items-center gap-2 px-2 text-[10px] font-black uppercase text-primary tracking-[0.2em] mb-2">
            <Activity className="h-3 w-3" />
            Live Pressure Assessment
          </div>

          {subjectsWithStress.map((subject) => (
            <Card key={subject.id} className="group overflow-hidden border-none shadow-md bg-white dark:bg-slate-900 hover:shadow-xl transition-all duration-300">
              <div className="flex flex-col md:flex-row min-h-[160px]">
                {/* Status Bar Indicator */}
                <div className={cn("w-2 shrink-0 transition-colors", subject.colorClass)} />
                
                <div className="flex-1 p-6 flex flex-col gap-6">
                  <div className="flex flex-wrap justify-between items-start gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-3">
                        <h3 className="text-2xl font-black font-headline text-slate-900 dark:text-slate-50 tracking-tight">{subject.name}</h3>
                        <Badge variant={subject.badgeVariant} className="px-2 py-0 text-[10px] font-black tracking-widest uppercase border-none">
                          {subject.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-xs font-bold text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5" />
                          {subject.remainingTopics} Topics Remaining
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          {subject.daysLeft} Days to Deadline
                        </span>
                      </div>
                    </div>

                    <div className="text-right flex flex-col items-end">
                      <span className="text-[10px] font-black uppercase text-muted-foreground tracking-tighter opacity-70 mb-1">Stress Score</span>
                      <div className="flex items-baseline gap-1">
                        <span className={cn("text-4xl font-black tabular-nums tracking-tighter", subject.textClass)}>
                          {subject.stress.toFixed(1)}
                        </span>
                        <span className="text-xs font-bold text-muted-foreground">pts</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-end">
                      <span className="text-[10px] font-black uppercase tracking-[0.1em] text-slate-400 dark:text-slate-500">
                        Relative Intensity Bar
                      </span>
                      <span className={cn("text-xs font-black uppercase", subject.textClass)}>
                        {subject.status} Pressure
                      </span>
                    </div>
                    {/* Horizontal Comparison Bar */}
                    <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shadow-inner">
                      <div 
                        className={cn("h-full transition-all duration-1000 ease-out rounded-full", subject.colorClass)}
                        style={{ width: `${Math.min((subject.stress / 20) * 100, 100)}%` }} // Normalized against a max score of 20
                      />
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}