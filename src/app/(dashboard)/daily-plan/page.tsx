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
        
        // Allocate topics proportionally: remaining_topics / days_left
        const topicsToday = daysLeft > 0 ? Math.ceil(remainingTopics / daysLeft) : remainingTopics;
        
        // Filter out completed subjects or those with no topics left
        if (remainingTopics <= 0 || topicsToday <= 0) return null;

        // Priority Logic based on urgency and time sensitivity
        let priority: "High" | "Medium" | "Low" = "Low";
        if (urgency > 0.8 || daysLeft < 3) priority = "High";
        else if (urgency > 0.3) priority = "Medium";

        // Estimated Study Time: approx 45 mins per topic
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
      .sort((a, b) => b.urgency - a.urgency); // Sort by urgency index
  }, [subjects]);

  if (subjectsLoading) return (
    <div className="p-8 flex flex-col gap-6">
      <div className="h-10 w-48 bg-slate-200 animate-pulse rounded-md" />
      <div className="grid gap-6">
        {[1, 2, 3].map(i => <div key={i} className="h-44 bg-slate-100 animate-pulse rounded-2xl" />)}
      </div>
    </div>
  );

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-black font-headline tracking-tight text-slate-900">Today's Study Load</h1>
        <p className="text-muted-foreground text-lg font-medium leading-relaxed">
          Proportional topic allocation based on exam proximity, difficulty, and remaining workload.
        </p>
      </div>

      {dailyTasks.length === 0 ? (
        <Card className="bg-slate-50 border-dashed border-2 flex flex-col items-center justify-center py-24 text-center">
          <CalendarClock className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
          <h3 className="text-xl font-bold font-headline mb-2 text-slate-800">Workspace Clear</h3>
          <p className="text-muted-foreground max-w-sm mb-6 font-medium">
            You're all caught up for today! Ensure your subject list is up to date to keep your momentum.
          </p>
          <Button variant="outline" asChild className="rounded-full px-6 shadow-sm bg-white">
            <a href="/subjects/add">Add Subjects</a>
          </Button>
        </Card>
      ) : (
        <div className="grid gap-6">
          <div className="flex items-center gap-2 px-2 text-[10px] font-black uppercase text-primary tracking-[0.2em] mb-2">
            <ListChecks className="h-3 w-3" />
            Strategic Agenda
          </div>
          
          {dailyTasks.map((task) => (
            <Card key={task.id} className="group overflow-hidden border-none shadow-md bg-white hover:shadow-xl transition-all duration-300">
              <div className="flex flex-col md:flex-row min-h-[160px]">
                {/* Visual Urgency Indicator */}
                <div className={cn(
                  "w-1.5 md:w-2 shrink-0 transition-colors",
                  task.priority === "High" ? "bg-destructive" : task.priority === "Medium" ? "bg-orange-500" : "bg-primary"
                )} />
                
                <div className="flex-1 p-6 flex flex-col">
                  <div className="flex flex-wrap justify-between items-start gap-4 mb-auto">
                    <div className="space-y-1.5">
                      <h3 className="text-2xl font-black font-headline text-slate-900 tracking-tight">{task.name}</h3>
                      <div className="flex items-center gap-3">
                        <Badge 
                          variant={task.priority === "High" ? "destructive" : "secondary"}
                          className="px-2 py-0 text-[9px] font-black tracking-widest uppercase border-none"
                        >
                          {task.priority} Priority
                        </Badge>
                        <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          Est. {task.estimatedMinutes} mins
                        </span>
                      </div>
                    </div>
                    
                    <div className="text-right flex flex-col items-end">
                      <span className="text-[10px] font-black uppercase text-muted-foreground tracking-tighter opacity-70">Urgency Index</span>
                      <span className={cn(
                        "text-2xl font-black tabular-nums",
                        task.urgency > 0.8 ? "text-destructive" : task.urgency > 0.3 ? "text-orange-600" : "text-primary"
                      )}>
                        {task.urgency.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 bg-slate-50/80 rounded-2xl p-4 md:p-5 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group-hover:bg-slate-50 transition-colors">
                    <div className="space-y-1">
                      <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block">Daily Target</span>
                      <p className="text-slate-700 font-semibold leading-none">
                        Complete <span className="font-black text-slate-900 text-lg mx-1">{task.topicsToday}</span> specific topics
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 flex items-center gap-2 shadow-sm">
                        <TrendingUp className="h-3.5 w-3.5 text-primary" />
                        <span className="text-[11px] font-black text-slate-700 uppercase tracking-tight">
                          {task.daysLeft} Days to Exam
                        </span>
                      </div>
                      <Button variant="ghost" size="icon" className="rounded-full hover:bg-white hover:shadow-md transition-all group-hover:translate-x-1">
                        <ArrowRight className="h-5 w-5 text-slate-400 group-hover:text-primary" />
                      </Button>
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
