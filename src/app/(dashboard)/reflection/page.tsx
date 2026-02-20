"use client";

import { useState } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import { generateWeeklyReflection, WeeklyReflectionOutput } from "@/ai/flows/generate-weekly-reflection";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  FileText, 
  Loader2, 
  BrainCircuit, 
  TrendingUp, 
  Target, 
  Sparkles,
  CheckCircle2,
  Quote
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { calculateStress, calculateDaysLeft } from "@/lib/db";
import { Badge } from "@/components/ui/badge";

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
      toast({ 
        variant: "destructive", 
        title: "Missing Data", 
        description: "Please add at least one subject to generate an analysis." 
      });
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
          backlogTopics: weakest.backlog_topics || 0
        },
        highestStressSubject: {
          name: stressed.name,
          stressLevel: parseFloat(calculateStress(stressed).toFixed(1)),
          difficulty: stressed.difficulty,
          remainingTopics: (stressed.total_topics - stressed.completed_topics) + (stressed.backlog_topics || 0)
        },
        closestExam: {
          subjectName: closest.name,
          daysLeft: calculateDaysLeft(closest.exam_date)
        }
      };

      const result = await generateWeeklyReflection(input);
      setReflection(result);
    } catch (error: any) {
      toast({ 
        variant: "destructive", 
        title: "Reflection failed", 
        description: error.message || "An error occurred while generating your reflection." 
      });
    } finally {
      setLoading(false);
    }
  };

  if (subjectsLoading) return (
    <div className="p-8 flex flex-col items-center justify-center min-h-[400px]">
      <Loader2 className="h-10 w-10 text-primary animate-spin mb-4" />
      <p className="text-muted-foreground font-medium">Gathering academic insights...</p>
    </div>
  );

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto flex flex-col gap-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <Badge variant="secondary" className="px-2 py-0.5 text-[10px] uppercase tracking-widest font-bold">
            Intelligent Review
          </Badge>
          <h1 className="text-4xl font-black font-headline tracking-tight text-slate-900">Weekly Reflection</h1>
          <p className="text-muted-foreground text-lg font-medium leading-relaxed max-w-2xl">
            Leverage AI to analyze your academic momentum and receive strategic guidance for the week ahead.
          </p>
        </div>
        <Button 
          onClick={handleGenerateReflection} 
          disabled={loading} 
          size="lg" 
          className="rounded-full px-8 shadow-lg hover:shadow-primary/20 transition-all font-bold h-12"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <BrainCircuit className="mr-2 h-5 w-5" />
              Generate Analysis
            </>
          )}
        </Button>
      </div>

      {!reflection ? (
        <Card className="bg-white border-none shadow-xl py-24 text-center overflow-hidden relative group">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent opacity-50" />
          <FileText className="h-20 w-20 text-slate-200 mx-auto mb-6 transition-transform group-hover:scale-110 duration-500" />
          <h3 className="text-2xl font-black text-slate-800 font-headline mb-3">Ready for your weekly check-in?</h3>
          <p className="text-muted-foreground max-w-sm mx-auto font-medium px-4">
            ExamSmart will evaluate your progress metrics, stress levels, and exam dates to synthesize a personalized action plan.
          </p>
        </Card>
      ) : (
        <div className="grid gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          {/* Performance Summary */}
          <Card className="border-none shadow-xl bg-white overflow-hidden">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-xl">
                  <TrendingUp className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-xl font-black font-headline">Performance Summary</CardTitle>
                  <CardDescription>Synthesized overview of your current week</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-lg leading-relaxed text-slate-700 font-medium italic">
                "{reflection.performanceSummary}"
              </p>
            </CardContent>
          </Card>

          {/* Improvement Suggestions */}
          <div className="grid gap-6">
            <div className="flex items-center gap-2 px-2 text-[10px] font-black uppercase text-primary tracking-[0.2em]">
              <Target className="h-3 w-3" />
              Strategic Improvements
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reflection.improvementSuggestions.map((suggestion, index) => (
                <Card key={index} className="border-none shadow-md bg-white hover:shadow-lg transition-all border-t-4 border-t-primary/20">
                  <CardContent className="p-6 pt-8 relative">
                    <span className="absolute top-2 right-4 text-4xl font-black text-slate-50 italic select-none">0{index + 1}</span>
                    <div className="flex flex-col gap-4">
                      <div className="p-2 bg-slate-50 rounded-lg w-fit">
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                      </div>
                      <p className="text-sm font-bold text-slate-700 leading-relaxed">
                        {suggestion}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Motivation Line */}
          <Card className="bg-slate-900 text-white shadow-2xl border-none overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Sparkles className="h-32 w-32" />
            </div>
            <CardContent className="p-10 text-center space-y-6 relative z-10">
              <Quote className="h-8 w-8 text-primary mx-auto opacity-50" />
              <h2 className="text-2xl md:text-3xl font-black font-headline tracking-tight leading-tight">
                {reflection.motivationLine}
              </h2>
              <div className="flex items-center justify-center gap-2">
                <div className="h-px w-8 bg-primary" />
                <span className="text-[10px] font-black uppercase tracking-widest text-primary">Stay Focused</span>
                <div className="h-px w-8 bg-primary" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
