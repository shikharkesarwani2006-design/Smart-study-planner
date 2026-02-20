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
  Layers,
  Thermometer,
  BrainCircuit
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
    <div className="p-12 space-y-8 max-w-5xl mx-auto">
      <div className="h-10 w-48 bg-white/5 animate-pulse rounded-full" />
      <div className="space-y-6">
        {[1, 2, 3].map(i => <div key={i} className="h-40 bg-white/5 animate-pulse rounded-[32px]" />)}
      </div>
    </div>
  );

  const safeSubjects = subjects || [];
  
  const subjectsWithStress = safeSubjects.map(s => {
    const stress = calculateStress(s);
    const daysLeft = calculateDaysLeft(s.exam_date);
    const remainingTopics = (s.total_topics || 0) - (s.completed_topics || 0) + (s.backlog_topics || 0);
    
    let status: "Low" | "Moderate" | "Critical" = "Low";
    let colorClass = "bg-primary shadow-[0_0_20px_rgba(14,165,233,0.4)]";
    let textClass = "text-primary";
    let badgeVariant: "secondary" | "default" | "destructive" = "secondary";

    if (stress >= 10) {
      status = "Critical";
      colorClass = "bg-destructive shadow-[0_0_20px_rgba(239,68,68,0.4)]";
      textClass = "text-destructive";
      badgeVariant = "destructive";
    } else if (stress >= 4) {
      status = "Moderate";
      colorClass = "bg-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.4)]";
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
    <div className="p-6 md:p-10 max-w-6xl mx-auto flex flex-col gap-12">
      <div className="space-y-3">
        <Badge variant="outline" className="px-4 py-1 text-[10px] uppercase tracking-[0.4em] font-black border-primary/20 bg-primary/5 text-primary rounded-full">
          Neural Pressure Sensor
        </Badge>
        <h1 className="text-4xl md:text-5xl font-black font-headline tracking-tighter text-white">Academic Stress Meter</h1>
        <p className="text-muted-foreground/60 text-lg font-medium max-w-2xl">
          Deterministic workload intensity analysis derived from topic complexity, volume, and time horizon telemetry.
        </p>
      </div>

      {subjectsWithStress.length === 0 ? (
        <Card className="p-24 flex flex-col items-center justify-center text-center border-white/5 bg-white/[0.02] backdrop-blur-3xl rounded-[48px] border-dashed">
          <ShieldCheck className="h-24 w-24 text-white/5 mb-8" />
          <h3 className="text-3xl font-black text-white mb-3">System Clear</h3>
          <p className="text-muted-foreground/60 max-w-sm mb-10 font-medium">
            No active pressure strings detected. Initialize subjects to begin structural workload analysis.
          </p>
        </Card>
      ) : (
        <div className="space-y-8">
          <div className="flex items-center gap-3 px-2 text-[10px] font-black uppercase text-primary tracking-[0.4em] opacity-40">
            <Activity className="h-4 w-4" />
            Live Structural Assessment Feed
          </div>

          <div className="grid gap-8">
            {subjectsWithStress.map((subject) => (
              <Card key={subject.id} className="group overflow-hidden border-white/5 bg-white/[0.02] backdrop-blur-3xl rounded-[32px] hover:border-white/10 transition-all duration-500 hover:-translate-y-1">
                <div className="flex flex-col md:flex-row min-h-[180px]">
                  {/* Status Indicator Pulse */}
                  <div className={cn("w-2 shrink-0 transition-all duration-700", subject.colorClass)} />
                  
                  <div className="flex-1 p-8 md:p-10 flex flex-col gap-10">
                    <div className="flex flex-wrap justify-between items-start gap-8">
                      <div className="space-y-3">
                        <div className="flex items-center gap-5">
                          <h3 className="text-3xl font-black text-white tracking-tighter group-hover:text-primary transition-colors">{subject.name}</h3>
                          <Badge variant={subject.badgeVariant} className="px-4 py-1 text-[10px] font-black tracking-widest uppercase border-none rounded-xl">
                            {subject.status} Intensity
                          </Badge>
                        </div>
                        <div className="flex items-center gap-8 text-[10px] font-black uppercase tracking-widest text-white/30">
                          <span className="flex items-center gap-2.5">
                            <Layers className="h-4 w-4" />
                            {subject.remainingTopics} Topics Outstanding
                          </span>
                          <span className="flex items-center gap-2.5">
                            <Calendar className="h-4 w-4" />
                            {subject.daysLeft} Days to Deadline
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end">
                        <span className="text-[9px] font-black uppercase text-white/20 tracking-[0.4em] mb-2">Stress Score</span>
                        <div className="flex items-baseline gap-2">
                          <span className={cn("text-5xl font-black tabular-nums tracking-tighter", subject.textClass)}>
                            {subject.stress.toFixed(1)}
                          </span>
                          <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">Points</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex justify-between items-end px-1">
                        <div className="flex items-center gap-3">
                          <BrainCircuit className="h-4 w-4 text-white/20" />
                          <span className="text-[9px] font-black uppercase tracking-[0.5em] text-white/20">
                            Neural Load Bar
                          </span>
                        </div>
                        <span className={cn("text-[10px] font-black uppercase tracking-widest", subject.textClass)}>
                          {subject.status} Pressure Pulse
                        </span>
                      </div>
                      <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden p-0.5 border border-white/5">
                        <div 
                          className={cn("h-full transition-all duration-1000 ease-out rounded-full", subject.colorClass)}
                          style={{ width: `${Math.min((subject.stress / 20) * 100, 100)}%` }}
                        />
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
