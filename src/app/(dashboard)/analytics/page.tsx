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
  LineChart,
  Line,
  AreaChart,
  Area
} from "recharts";
import { 
  Activity, 
  AlertCircle, 
  TrendingUp, 
  Zap, 
  ShieldCheck,
  BarChart3,
  Calendar,
  CheckCircle2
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {[1, 2].map(i => <div key={i} className="h-96 bg-slate-100 animate-pulse rounded-2xl" />)}
      </div>
    </div>
  );

  const safeSubjects = subjects || [];
  
  // 1. Completion Data
  const completionData = safeSubjects.map(s => ({
    name: s.name,
    percentage: Math.round(((s.completed_topics || 0) / (s.total_topics || 1)) * 100),
    total: s.total_topics,
    completed: s.completed_topics
  })).sort((a, b) => b.percentage - a.percentage);

  // 2. Stress Data
  const stressData = safeSubjects.map(s => {
    const stress = calculateStress(s);
    let label = "Low";
    let color = "hsl(var(--secondary))"; 
    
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
    };
  }).sort((a, b) => b.stress - a.stress);

  // 3. Trend Data (Derived from last_update activity)
  // We sort subjects by their last update to create a cumulative "completion event" timeline
  const trendData = safeSubjects
    .filter(s => s.last_update)
    .sort((a, b) => {
      const dateA = a.last_update?.toDate ? a.last_update.toDate() : new Date(a.last_update);
      const dateB = b.last_update?.toDate ? b.last_update.toDate() : new Date(b.last_update);
      return dateA.getTime() - dateB.getTime();
    })
    .map((s, i, arr) => {
      const date = s.last_update?.toDate ? s.last_update.toDate() : new Date(s.last_update);
      const cumulative = arr.slice(0, i + 1).reduce((sum, curr) => sum + (curr.completed_topics || 0), 0);
      return {
        timestamp: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        completed: cumulative,
        subject: s.name
      };
    });

  const categoryCounts = {
    Low: stressData.filter(d => d.label === "Low").length,
    Moderate: stressData.filter(d => d.label === "Moderate").length,
    Critical: stressData.filter(d => d.label === "Critical").length,
  };

  return (
    <div className="p-6 md:p-10 max-w-[1600px] mx-auto flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-black font-headline tracking-tight text-slate-900">Academic Intelligence</h1>
        <p className="text-muted-foreground text-lg font-medium">
          Detailed metrics and trend analysis across your entire academic portfolio.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-md bg-white overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-secondary/10 rounded-2xl text-secondary">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-0.5">
                <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Mastery Rate</p>
                <h3 className="text-2xl font-black text-slate-900">
                  {safeSubjects.length > 0 
                    ? Math.round(completionData.reduce((a, b) => a + b.percentage, 0) / safeSubjects.length) 
                    : 0}%
                </h3>
              </div>
            </div>
            <p className="text-xs text-muted-foreground font-medium">Average completion across all subjects.</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md bg-white overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-primary/10 rounded-2xl text-primary">
                <TrendingUp className="h-6 w-6" />
              </div>
              <div className="space-y-0.5">
                <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Total Progress</p>
                <h3 className="text-2xl font-black text-slate-900">
                  {safeSubjects.reduce((a, b) => a + (b.completed_topics || 0), 0)} Topics
                </h3>
              </div>
            </div>
            <p className="text-xs text-muted-foreground font-medium">Cumulative topics completed to date.</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md bg-white overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-destructive/10 rounded-2xl text-destructive">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div className="space-y-0.5">
                <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">High Pressure</p>
                <h3 className="text-2xl font-black text-slate-900">{categoryCounts.Critical} Subjects</h3>
              </div>
            </div>
            <p className="text-xs text-muted-foreground font-medium">Areas requiring immediate strategic focus.</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Completion Bar Chart */}
        <Card className="border-none shadow-xl bg-white">
          <CardHeader>
            <CardTitle className="text-xl font-black font-headline text-slate-900">Topic Mastery</CardTitle>
            <CardDescription>Percentage completion per subject</CardDescription>
          </CardHeader>
          <CardContent className="h-[400px]">
            {completionData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={completionData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    fontSize={11} 
                    fontWeight={700}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                  />
                  <YAxis axisLine={false} tickLine={false} fontSize={11} domain={[0, 100]} />
                  <Tooltip 
                    cursor={{ fill: 'hsl(var(--muted)/0.4)' }}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="percentage" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={<BarChart3 className="h-10 w-10" />} message="No data for completion analysis" />
            )}
          </CardContent>
        </Card>

        {/* Progress Trend Line Chart */}
        <Card className="border-none shadow-xl bg-white">
          <CardHeader>
            <CardTitle className="text-xl font-black font-headline text-slate-900">Learning Momentum</CardTitle>
            <CardDescription>Cumulative topic completion trend</CardDescription>
          </CardHeader>
          <CardContent className="h-[400px]">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                  <XAxis dataKey="timestamp" axisLine={false} tickLine={false} fontSize={11} fontWeight={700} />
                  <YAxis axisLine={false} tickLine={false} fontSize={11} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="completed" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={4} 
                    fillOpacity={1} 
                    fill="url(#colorCompleted)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={<Activity className="h-10 w-10" />} message="No activity recorded for trend analysis" />
            )}
          </CardContent>
        </Card>

        {/* Stress Comparison Chart */}
        <Card className="lg:col-span-2 border-none shadow-xl bg-white">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-black font-headline text-slate-900">Stress & Deadline Intensity</CardTitle>
                <CardDescription>Relative workload pressure across all modules</CardDescription>
              </div>
              <Zap className="h-6 w-6 text-primary opacity-30" />
            </div>
          </CardHeader>
          <CardContent className="h-[450px]">
            {stressData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stressData} layout="vertical" margin={{ left: 50, right: 50, top: 10, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.3} />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    width={140} 
                    fontSize={11}
                    fontWeight={800}
                    tick={{ fill: 'hsl(var(--foreground))' }}
                  />
                  <Tooltip 
                    cursor={{ fill: 'hsl(var(--muted)/0.4)' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-white p-4 border-none shadow-2xl rounded-2xl flex flex-col gap-2 min-w-[220px]">
                            <p className="font-black text-slate-900 text-sm border-b pb-2 mb-1">{data.name}</p>
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black uppercase text-muted-foreground">Pressure Status</span>
                              <span className="font-black" style={{ color: data.color }}>{data.label}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black uppercase text-muted-foreground">Score</span>
                              <span className="font-black text-slate-900">{data.stress}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black uppercase text-muted-foreground">Deadline</span>
                              <span className="font-bold text-slate-600">{data.daysLeft} Days</span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="stress" radius={[0, 10, 10, 0]} barSize={32}>
                    {stressData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={<Calendar className="h-10 w-10" />} message="Add subjects to see pressure analysis" />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function EmptyState({ icon, message }: { icon: React.ReactNode, message: string }) {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
      <div className="mb-4">{icon}</div>
      <p className="font-bold">{message}</p>
    </div>
  );
}
