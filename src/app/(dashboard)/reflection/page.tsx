"use client";

import { useState } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import { generateWeeklyReflection, WeeklyReflectionOutput } from "@/ai/flows/generate-weekly-reflection";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  FileText, 
  Loader2, 
  BrainCircuit, 
  TrendingUp, 
  Compass, 
  Target, 
  AlertTriangle,
  Lightbulb
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { calculateStress, calculateDaysLeft } from "@/lib/db";

export default function ReflectionPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const [reflection, setReflection] = useState<WeeklyReflectionOutput | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const subjectsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, "users", user.uid, "subjects");
  }, [firestore, user]);

  const { data: subjects, isLoading: subjectsLoading } = useCollection(subjectsQuery);

  const handleGenerateReflection = async () => {
    const safeSubjects = subjects || [];
    if (safeSubjects.length === 0) {
      toast({ variant: "destructive", title: "No subjects found", description: "Add subjects to reflect on your week." });
      return;
    }

    setLoading(true);
    try {
      const totalT = safeSubjects.reduce((a, b) => a + b.total_topics, 0);
      const complT = safeSubjects.reduce((a, b) => a + b.completed_topics, 0);
      const overallP = totalT > 0 ? (complT / totalT) * 100 : 0;

      const weakest = [...safeSubjects].sort((a, b) => (a.completed_topics/a.total_topics) - (b.completed_topics/b.total_topics))[0];
      const stressed = [...safeSubjects].sort((a, b) => calculateStress(b) - calculateStress(a))[0];
      const closest = [...safeSubjects].sort((a, b) => calculateDaysLeft(a.exam_date) - calculateDaysLeft(b.exam_date))[0];

      const input = {
        overallProgressPercentage: Math.round(overallP),
        weakestSubject: {
          name: weakest.name,
          completedTopics: weakest.completed_topics,
          totalTopics: weakest.total_topics,
          difficulty: weakest.difficulty,
          backlogTopics: weakest.backlog_topics
        },
        highestStressSubject: {
          name: stressed.name,
          stressLevel: parseFloat(calculateStress(stressed).toFixed(1)),
          difficulty: stressed.difficulty,
          remainingTopics: stressed.total_topics - stressed.completed_topics + stressed.backlog_topics
        },
        closestExam: {
          subjectName: closest.name,
          daysLeft: calculateDaysLeft(closest.exam_date)
        }
      };

      const result = await generateWeeklyReflection(input);
      setReflection(result);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Reflection failed", description: error.message });
    } finally {
      setLoading(false);
    }
  };

  if (subjectsLoading) return <div className="p-8">Gathering weekly data...</div>;

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto flex flex-col gap-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-headline">Weekly Reflection</h1>
          <p className="text-muted-foreground">Strategic analysis of your academic week and looking ahead.</p>
        </div>
        <Button onClick={handleGenerateReflection} disabled={loading} size="lg" variant="secondary">
          {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <BrainCircuit className="mr-2 h-5 w-5" />}
          Generate Analysis
        </Button>
      </div>

      {!reflection ? (
        <Card className="bg-slate-50 border-dashed border-2 py-16 text-center">
          <FileText className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-muted-foreground">Ready for your weekly check-in?</h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto mt-2">
            ExamSmart will look at your progress, stress levels, and exam dates to give you a personalized action plan.
          </p>
        </Card>
      ) : (
        <div className="grid gap-8">
          <Card className="shadow-md border-primary/10 overflow-hidden">
            <CardHeader className="bg-primary/5 border-b">
              <CardTitle className="flex items-center gap-2 font-headline">
                <TrendingUp className="h-5 w-5 text-primary" />
                Overall Progress Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <p className="text-lg leading-relaxed">{reflection.overallSummary}</p>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-l-4 border-l-destructive shadow-sm">
              <CardHeader>
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-destructive flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Weakest Subject Strategy
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">{reflection.weakestSubjectReflection}</p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-orange-500 shadow-sm">
              <CardHeader>
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-orange-600 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Stress Management
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">{reflection.highestStressSubjectReflection}</p>
              </CardContent>
            </Card>
          </div>

          <Card className="border-l-4 border-l-secondary shadow-sm">
            <CardHeader>
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-secondary flex items-center gap-2">
                <Compass className="h-4 w-4" />
                Upcoming Exam focus
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed">{reflection.closestExamReflection}</p>
            </CardContent>
          </Card>

          <Card className="bg-secondary text-secondary-foreground shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-headline">
                <Lightbulb className="h-6 w-6 text-yellow-300" />
                Strategic Action Plan for Next Week
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-invert max-w-none">
                <p className="text-lg opacity-90 leading-relaxed whitespace-pre-wrap">{reflection.actionPlan}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
