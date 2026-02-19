"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { getSubjects, Subject, calculateDaysLeft } from "@/lib/db";
import { generateDailyStudyPlan, DailyStudyPlanOutput } from "@/ai/flows/generate-daily-study-plan";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, CheckCircle2, ListChecks, CalendarClock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function DailyPlanPage() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [plan, setPlan] = useState<DailyStudyPlanOutput | null>(null);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      getSubjects(user.uid)
        .then(setSubjects)
        .finally(() => setDataLoading(false));
    }
  }, [user]);

  const handleGeneratePlan = async () => {
    if (subjects.length === 0) {
      toast({ 
        variant: "destructive", 
        title: "No subjects found", 
        description: "Please add subjects first to generate a plan." 
      });
      return;
    }

    setLoading(true);
    try {
      const input = {
        subjects: subjects.map(s => ({
          name: s.name,
          difficulty: s.difficulty,
          remaining_topics: s.total_topics - s.completed_topics + s.backlog_topics,
          days_left: calculateDaysLeft(s.exam_date),
        }))
      };
      const result = await generateDailyStudyPlan(input);
      setPlan(result);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Plan generation failed", description: error.message });
    } finally {
      setLoading(false);
    }
  };

  if (dataLoading) return <div className="p-8">Syncing subject data...</div>;

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto flex flex-col gap-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-headline">Daily Task Generator</h1>
          <p className="text-muted-foreground">AI-powered study schedule based on subject urgency.</p>
        </div>
        <Button onClick={handleGeneratePlan} disabled={loading} size="lg" className="shadow-lg hover:shadow-primary/20 transition-all">
          {loading ? (
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          ) : (
            <Sparkles className="mr-2 h-5 w-5" />
          )}
          {plan ? "Regenerate Plan" : "Generate Today's Plan"}
        </Button>
      </div>

      {!plan ? (
        <Card className="bg-slate-50 border-dashed border-2 flex flex-col items-center justify-center py-20 text-center">
          <CalendarClock className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-xl font-semibold mb-2">No Plan Yet</h3>
          <p className="text-muted-foreground max-w-sm">
            Click the button above to analyze your subjects and create a custom study plan for today.
          </p>
        </Card>
      ) : (
        <div className="grid gap-6">
          <div className="flex items-center gap-2 px-2 text-sm font-bold text-primary uppercase tracking-widest">
            <ListChecks className="h-4 w-4" />
            Your Targeted Tasks
          </div>
          {plan.daily_tasks.map((task, idx) => (
            <Card key={idx} className="border-l-4 border-l-primary shadow-sm hover:translate-x-1 transition-transform">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg font-bold flex justify-between">
                  {task.subject}
                  <Badge variant="secondary">Task {idx + 1}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">{task.description}</p>
                <div className="mt-4 flex items-center gap-2">
                  <Button variant="outline" size="sm" className="rounded-full">
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Mark as Done
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function Badge({ children, variant = "default" }: { children: React.ReactNode, variant?: "default" | "secondary" }) {
  const variants = {
    default: "bg-primary text-primary-foreground",
    secondary: "bg-secondary/10 text-secondary border border-secondary/20"
  };
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tighter ${variants[variant]}`}>
      {children}
    </span>
  );
}