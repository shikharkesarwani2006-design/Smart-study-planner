"use client";

import { useMemo } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import { calculateDaysLeft, calculateUrgency } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  ListChecks, 
  CalendarClock, 
  Clock, 
  TrendingUp,
  ArrowRight
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function DailyPlanPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const subjectsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, "users", user.uid, "subjects");
  }, [firestore, user]);

  const { data: subjects, isLoading: subjectsLoading } = useCollection(subjectsQuery);

  const dailyTasks = useMemo(() => {
    if (!subjects) return [];

    return subjects
      .map(s => {
        const daysLeft = calculateDaysLeft(s.exam_date);
        const remainingTopics = (s.total_topics || 0) - (s.completed_topics || 0) + (s.backlog_topics || 0);
        const urgency = calculateUrgency(s);
        
        const topicsToday = daysLeft > 0 ? Math.ceil(remainingTopics / daysLeft) : remainingTopics;
        
        if (remainingTopics <= 0 || topicsToday <= 0) return null;

        let priority: "High" | "Medium" | "Low" = "Low";
        if (urgency > 0.8 || daysLeft < 3) priority = "High";
        else if (urgency > 0.3) priority = "Medium";

        const estimatedMinutes = topicsToday * 45;

        return {
          id: s.id,
          name: s.name,
          topicsToday,
          priority,
          urgency,
          estimatedMinutes,
          daysLeft
        };
      })
      .filter((task): task is NonNullable<typeof task> => task !== null)
      .sort((a, b) => b.urgency - a.urgency);
  }, [subjects]);

  if (subjectsLoading) return (
    <div className="p-12 space-y-8 max-w-4xl mx-auto">
      <div className="h-10 w-48 bg-white/5 animate-pulse rounded-full" />
      <div className="space-y-6">
        {[1, 2, 3].map(i => <div key={i} className="h-44 bg-white/5 animate-pulse rounded-[32px]" />)}
      </div>
    </div>
  );

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto flex flex-col gap-12">
      <div className="space-y-3">
        <Badge variant="outline" className="px-4 py-1 text-[10px] uppercase tracking-[0.4em] font-black border-primary/20 bg-primary/5 text-primary rounded-full">
          Mission Agenda
        </Badge>
        <h1 className="text-4xl md:text-5xl font-black font-headline tracking-tighter text-white">Daily Operations</h1>
        <p className="text-muted-foreground/60 text-lg font-medium max-w-2xl">
          Deterministic workload allocation based on exam proximity and current backlog telemetry.
        </p>
      </div>

      {dailyTasks.length === 0 ? (
        <Card className="p-20 flex flex-col items-center justify-center text-center border-white/5 bg-white/[0.02] backdrop-blur-3xl rounded-[40px] border-dashed">
          <CalendarClock className="h-20 w-20 text-white/5 mb-8" />
          <h3 className="text-3xl font-black text-white mb-3">Agenda Clear</h3>
          <p className="text-muted-foreground/60 max-w-sm mb-10 font-medium">
            No active directives for this cycle. All neural nodes are synchronized and up to date.
          </p>
          <Button variant="outline" asChild className="rounded-2xl h-14 px-8 border-white/10 hover:bg-white/5 transition-all shadow-2xl">
            <a href="/subjects/add">Initialize Module</a>
          </Button>
        </Card>
      ) : (
        <div className="space-y-8">
          <div className="flex items-center gap-3 px-2 text-[10px] font-black uppercase text-primary tracking-[0.4em] opacity-40">
            <ListChecks className="h-4 w-4" />
            Operational Priority Stack
          </div>
          
          <div className="grid gap-8">
            {dailyTasks.map((task) => (
              <Card key={task.id} className="group relative overflow-hidden border-white/5 bg-white/[0.02] backdrop-blur-3xl rounded-[32px] hover:border-white/10 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_0_40px_rgba(0,0,0,0.4)]">
                <div className="flex flex-col md:flex-row min-h-[180px]">
                  {/* Visual Pulse Bar */}
                  <div className={cn(
                    "w-1.5 md:w-2 shrink-0 transition-all duration-700",
                    task.priority === "High" ? "bg-destructive shadow-[0_0_20px_rgba(239,68,68,0.4)]" : 
                    task.priority === "Medium" ? "bg-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.4)]" : 
                    "bg-primary shadow-[0_0_20px_rgba(14,165,233,0.4)]"
                  )} />
                  
                  <div className="flex-1 p-8 md:p-10 flex flex-col">
                    <div className="flex flex-wrap justify-between items-start gap-8 mb-auto">
                      <div className="space-y-3">
                        <h3 className="text-3xl font-black text-white tracking-tighter group-hover:text-primary transition-colors">{task.name}</h3>
                        <div className="flex flex-wrap items-center gap-5">
                          <Badge 
                            variant={task.priority === "High" ? "destructive" : "secondary"}
                            className="px-4 py-1.5 text-[10px] font-black tracking-widest uppercase border-none rounded-xl"
                          >
                            {task.priority} Priority
                          </Badge>
                          <span className="text-[10px] font-black text-white/40 uppercase tracking-widest flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            Est. {task.estimatedMinutes} Mins
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex flex-col items-end">
                        <span className="text-[9px] font-black uppercase text-white/20 tracking-[0.4em] mb-1">Urgency Index</span>
                        <span className={cn(
                          "text-4xl font-black tabular-nums tracking-tighter",
                          task.urgency > 0.8 ? "text-destructive" : task.urgency > 0.3 ? "text-orange-500" : "text-primary"
                        )}>
                          {task.urgency.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-10 p-6 rounded-2xl bg-black/40 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-6 group-hover:bg-black/60 transition-all">
                      <div className="space-y-1.5">
                        <span className="text-[9px] font-black uppercase text-white/20 tracking-[0.4em]">Target Load</span>
                        <p className="text-white/80 font-black text-lg tracking-tight leading-none">
                          Resolve <span className="text-primary text-2xl mx-1.5">{task.topicsToday}</span> Academic Topics
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-6">
                        <div className="flex flex-col items-end">
                          <span className="text-[9px] font-black text-white/20 uppercase tracking-widest mb-1">Horizon</span>
                          <span className="text-sm font-black text-white">{task.daysLeft} Days to Exam</span>
                        </div>
                        <Button variant="ghost" size="icon" className="h-12 w-12 rounded-xl bg-white/5 hover:bg-primary hover:text-white group-hover:translate-x-1 transition-all">
                          <ArrowRight className="h-6 w-6" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
