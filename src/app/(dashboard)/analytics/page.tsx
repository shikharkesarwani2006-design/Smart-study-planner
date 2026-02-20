"use client";

import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import { calculateStress, calculateDaysLeft } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  ResponsiveContainer, 
  Cell, 
  Tooltip,
  Legend,
  PieChart,
  Pie
} from "recharts";
import { 
  Activity, 
  AlertCircle, 
  Thermometer, 
  Zap, 
  ShieldCheck,
  BarChart3
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function AnalyticsPage() {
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map(i => <div key={i} className="h-32 bg-slate-100 animate-pulse rounded-2xl" />)}
      </div>
      <div className="h-96 bg-slate-100 animate-pulse rounded-2xl" />
    </div>
  );

  const safeSubjects = subjects || [];
  
  const stressData = safeSubjects.map(s => {
    const stress = calculateStress(s);
    let label = "Low";
    let color = "hsl(var(--secondary))"; // Using secondary for green/teal
    
    if (stress >= 10) {
      label = "Critical";
      color = "hsl(var(--destructive))";
    } else if (stress >= 4) {
      label = "Moderate";
      color = "hsl(var(--primary))";
    }

    return {
      name: s.name,
      stress: parseFloat(stress.toFixed(2)),
      label,
      color,
      daysLeft: calculateDaysLeft(s.exam_date),
      difficulty: s.difficulty
    };
  }).sort((a, b) => b.stress - a.stress);

  const categoryCounts = {
    Low: stressData.filter(d => d.label === "Low").length,
    Moderate: stressData.filter(d => d.label === "Moderate").length,
    Critical: stressData.filter(d => d.label === "Critical").length,
  };

  const pieData = [
    { name: 'Low', value: categoryCounts.Low, fill: 'hsl(var(--secondary))' },
    { name: 'Moderate', value: categoryCounts.Moderate, fill: 'hsl(var(--primary))' },
    { name: 'Critical', value: categoryCounts.Critical, fill: 'hsl(var(--destructive))' },
  ].filter(d => d.value > 0);

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-black font-headline tracking-tight text-slate-900">Stress Meter</h1>
        <p className="text-muted-foreground text-lg font-medium">
          A real-time pressure analysis based on workload density and deadline proximity.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-md bg-white overflow-hidden group">
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-secondary/10 rounded-2xl text-secondary">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div className="space-y-0.5">
                <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Stable Zones</p>
                <h3 className="text-2xl font-black text-slate-900">{categoryCounts.Low}</h3>
              </div>
            </div>
            <p className="text-xs text-muted-foreground font-medium">Subjects under manageable pressure levels.</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md bg-white overflow-hidden group">
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-primary/10 rounded-2xl text-primary">
                <Zap className="h-6 w-6" />
              </div>
              <div className="space-y-0.5">
                <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Active Pressure</p>
                <h3 className="text-2xl font-black text-slate-900">{categoryCounts.Moderate}</h3>
              </div>
            </div>
            <p className="text-xs text-muted-foreground font-medium">Require steady attention to avoid escalation.</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md bg-white overflow-hidden group">
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-destructive/10 rounded-2xl text-destructive">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div className="space-y-0.5">
                <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Critical Alert</p>
                <h3 className="text-2xl font-black text-slate-900">{categoryCounts.Critical}</h3>
              </div>
            </div>
            <p className="text-xs text-muted-foreground font-medium">Immediate intervention required to meet deadlines.</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 border-none shadow-xl bg-white">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-black font-headline text-slate-900">Intensity Comparison</CardTitle>
                <CardDescription>Stress score relative across all registered subjects</CardDescription>
              </div>
              <Activity className="h-5 w-5 text-primary opacity-30" />
            </div>
          </CardHeader>
          <CardContent className="h-[450px] pt-4">
            {stressData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stressData} layout="vertical" margin={{ left: 50, right: 30, top: 10, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.3} />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    width={120} 
                    fontSize={11}
                    fontWeight={700}
                    tick={{ fill: 'hsl(var(--foreground))' }}
                  />
                  <Tooltip 
                    cursor={{ fill: 'hsl(var(--muted)/0.4)' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-white p-4 border-none shadow-2xl rounded-2xl flex flex-col gap-2 min-w-[200px]">
                            <p className="font-black text-slate-900 text-sm border-b pb-2 mb-1">{data.name}</p>
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black uppercase text-muted-foreground">Stress Level</span>
                              <span className="font-black" style={{ color: data.color }}>{data.label}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black uppercase text-muted-foreground">Intensity Score</span>
                              <span className="font-black text-slate-900">{data.stress}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black uppercase text-muted-foreground">Time Remaining</span>
                              <span className="font-bold text-slate-600">{data.daysLeft} Days</span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="stress" radius={[0, 10, 10, 0]} barSize={24}>
                    {stressData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                <BarChart3 className="h-12 w-12 mb-4" />
                <p className="font-bold">No subject data available for analysis</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="border-none shadow-xl bg-white flex-1 overflow-hidden">
            <CardHeader className="pb-0">
              <CardTitle className="text-lg font-black font-headline">Distribution</CardTitle>
            </CardHeader>
            <CardContent className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={8}
                    stroke="none"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-3 px-4 pb-4">
                {pieData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full" style={{ backgroundColor: item.fill }} />
                      <span className="text-xs font-bold text-slate-700">{item.name} Pressure</span>
                    </div>
                    <span className="text-xs font-black text-slate-900">{item.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-xl bg-slate-900 text-white flex-1 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Thermometer className="h-24 w-24" />
            </div>
            <CardHeader>
              <CardTitle className="text-lg font-black font-headline">Smart Diagnosis</CardTitle>
            </CardHeader>
            <CardContent>
              {categoryCounts.Critical > 0 ? (
                <div className="space-y-4">
                  <p className="text-sm font-medium leading-relaxed opacity-80">
                    High intensity detected in <span className="font-black underline decoration-destructive underline-offset-4">{categoryCounts.Critical} subject(s)</span>.
                  </p>
                  <div className="bg-white/10 p-4 rounded-2xl border border-white/10">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-foreground/60 mb-1">Recommended Action</p>
                    <p className="text-xs font-bold italic">Prioritize topics with high difficulty and low completion on your Daily Task agenda immediately.</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm font-medium leading-relaxed opacity-80 italic">
                  Overall pressure levels are within healthy parameters. Maintain your current study consistency to prevent backlog accumulation.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
