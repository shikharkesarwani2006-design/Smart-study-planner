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
  ArrowRight,
  Activity,
  Cpu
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
    <div className="p-16 space-y-12 max-w-5xl mx-auto">
      <div className="h-12 w-64 bg-white/5 animate-pulse rounded-full" />
      <div className="space-y-10">
        {[1, 2, 3].map(i => <div key={i} className="h-48 bg-white/5 animate-pulse rounded-[40px]" />)}
      </div>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-16 pb-32">
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="px-5 py-1.5 text-[10px] uppercase tracking-[0.5em] font-black border-primary/20 bg-primary/5 text-primary rounded-full">
            Operational Agenda
          </Badge>
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-primary/40">
            <Activity className="h-3.5 w-3.5" />
            Ready for Sync
          </div>
        </div>
        <h1 className="text-6xl md:text-7xl font-black font-headline tracking-tighter text-white">Daily Operations</h1>
        <p className="text-muted-foreground/60 text-xl font-medium max-w-3xl leading-relaxed">
          Autonomous workload allocation derived from structural topic complexity, volume, and exam proximity telemetry.
        </p>
      </div>

      {dailyTasks.length === 0 ? (
        <Card className="p-28 flex flex-col items-center justify-center text-center border-white/5 bg-white/[0.01] backdrop-blur-3xl rounded-[64px] border-dashed shadow-3xl">
          <div className="p-10 glass-morphism rounded-full mb-10 animate-float">
            <CalendarClock className="h-24 w-24 text-primary/10" />
          </div>
          <h3 className="text-4xl font-black text-white tracking-tighter mb-4">Agenda Synchronized</h3>
          <p className="text-muted-foreground/50 max-w-md mb-12 text-lg font-medium leading-relaxed">
            All neural academic strings are currently updated. No high-urgency directives identified for the current cycle.
          </p>
          <Button variant="outline" asChild className="rounded-[24px] h-18 px-12 text-lg border-white/10 hover:bg-white/5 transition-all shadow-2xl group">
            <Link href="/subjects/add" className="flex items-center">
              Initialize Directive
              <Cpu className="ml-3 h-5 w-5 group-hover:rotate-12 transition-all" />
            </Link>
          </Button>
        </Card>
      ) : (
        <div className="space-y-12">
          <div className="flex items-center gap-4 px-3 text-[11px] font-black uppercase text-primary/40 tracking-[0.6em]">
            <div className="h-px w-10 bg-primary/20" />
            Priority Operational Stack
          </div>
          
          <div className="grid gap-10">
            {dailyTasks.map((task) => (
              <Card key={task.id} className="group relative overflow-hidden border-white/5 bg-white/[0.02] backdrop-blur-3xl rounded-[48px] hover-lift">
                <div className="flex flex-col md:flex-row min-h-[220px]">
                  {/* Status Glimmer Bar */}
                  <div className={cn(
                    "w-2 md:w-3 shrink-0 transition-all duration-1000",
                    task.priority === "High" ? "bg-destructive shadow-[0_0_30px_rgba(239,68,68,0.5)]" : 
                    task.priority === "Medium" ? "bg-orange-500 shadow-[0_0_30px_rgba(249,115,22,0.5)]" : 
                    "bg-primary shadow-[0_0_30px_rgba(14,165,233,0.5)]"
                  )} />
                  
                  <div className="flex-1 p-10 md:p-14 flex flex-col">
                    <div className="flex flex-wrap justify-between items-start gap-10 mb-auto">
                      <div className="space-y-5">
                        <div className="flex items-center gap-5">
                          <h3 className="text-4xl font-black text-white tracking-tighter group-hover:text-primary transition-colors">{task.name}</h3>
                          <Badge 
                            variant={task.priority === "High" ? "destructive" : "secondary"}
                            className="px-5 py-2 text-[10px] font-black tracking-[0.2em] uppercase border-none rounded-xl"
                          >
                            {task.priority} Priority
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-10">
                          <span className="text-[11px] font-black text-white/30 uppercase tracking-[0.3em] flex items-center gap-3">
                            <Clock className="h-4.5 w-4.5" />
                            Est. {task.estimatedMinutes} Mins
                          </span>
                          <span className="text-[11px] font-black text-white/30 uppercase tracking-[0.3em] flex items-center gap-3">
                            <CalendarClock className="h-4.5 w-4.5" />
                            {task.daysLeft} Cycles to Final
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex flex-col items-end">
                        <span className="text-[10px] font-black uppercase text-white/10 tracking-[0.6em] mb-2">Urgency Index</span>
                        <span className={cn(
                          "text-5xl font-black tabular-nums tracking-tighter",
                          task.urgency > 0.8 ? "text-destructive" : task.urgency > 0.3 ? "text-orange-500" : "text-primary"
                        )}>
                          {task.urgency.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-12 p-8 rounded-[32px] bg-black/40 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-10 group-hover:bg-black/60 transition-all">
                      <div className="space-y-2">
                        <span className="text-[10px] font-black uppercase text-white/10 tracking-[0.5em]">Target Operational Load</span>
                        <p className="text-white/70 font-black text-xl tracking-tight leading-none">
                          Resolve <span className="text-primary text-3xl mx-2 shadow-primary/20">{task.topicsToday}</span> Academic Nodes
                        </p>
                      </div>
                      
                      <Button variant="ghost" className="h-16 px-8 rounded-3xl bg-white/5 hover:bg-primary hover:text-white group-hover:translate-x-1 transition-all border border-white/5 font-black text-[11px] uppercase tracking-widest">
                        Initialize Task
                        <ArrowRight className="ml-3 h-5 w-5" />
                      </Button>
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