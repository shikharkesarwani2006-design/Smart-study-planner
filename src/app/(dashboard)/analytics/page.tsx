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
      <div className="h-10 w-48 bg-white/5 animate-pulse rounded-md" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map(i => <div key={i} className="h-32 bg-white/5 animate-pulse rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {[1, 2].map(i => <div key={i} className="h-96 bg-white/5 animate-pulse rounded-2xl" />)}
      </div>
    </div>
  );

  const safeSubjects = subjects || [];
  
  const completionData = safeSubjects.map(s => ({
    name: s.name,
    percentage: Math.round(((s.completed_topics || 0) / (s.total_topics || 1)) * 100),
    total: s.total_topics,
    completed: s.completed_topics
  })).sort((a, b) => b.percentage - a.percentage);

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
    <div className="p-6 md:p-10 max-w-[1600px] mx-auto flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <h1 className="text-4xl md:text-5xl font-black font-headline tracking-tighter text-white">Neural Analytics</h1>
        <p className="text-muted-foreground/60 text-lg font-medium max-w-2xl">
          High-fidelity data synthesis across your entire academic operational layer.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard 
          label="Mastery Rate" 
          value={safeSubjects.length > 0 ? `${Math.round(completionData.reduce((a, b) => a + b.percentage, 0) / safeSubjects.length)}%` : "0%"} 
          icon={<CheckCircle2 />} 
          variant="secondary" 
        />
        <MetricCard 
          label="Topics Logged" 
          value={safeSubjects.reduce((a, b) => a + (b.completed_topics || 0), 0).toString()} 
          icon={<TrendingUp />} 
          variant="primary" 
        />
        <MetricCard 
          label="Pressure Zones" 
          value={categoryCounts.Critical.toString()} 
          icon={<AlertCircle />} 
          variant="destructive" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <Card className="p-8 border-white/5 bg-white/[0.02] backdrop-blur-3xl hover:border-white/10 transition-all group">
          <CardHeader className="px-0 pt-0">
            <CardTitle className="text-2xl font-black">Topic Mastery</CardTitle>
            <CardDescription>Preparation percentage per neural node</CardDescription>
          </CardHeader>
          <CardContent className="px-0 h-[400px]">
            {completionData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={completionData} margin={{ top: 10, right: 0, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    fontSize={10} 
                    fontWeight={900}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                    tick={{ fill: 'rgba(255,255,255,0.4)' }}
                  />
                  <YAxis axisLine={false} tickLine={false} fontSize={10} tick={{ fill: 'rgba(255,255,255,0.4)' }} domain={[0, 100]} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{ backgroundColor: '#02040a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px' }}
                  />
                  <Bar dataKey="percentage" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={<BarChart3 className="h-10 w-10" />} message="No data for completion analysis" />
            )}
          </CardContent>
        </Card>

        <Card className="p-8 border-white/5 bg-white/[0.02] backdrop-blur-3xl hover:border-white/10 transition-all group">
          <CardHeader className="px-0 pt-0">
            <CardTitle className="text-2xl font-black">Sync Momentum</CardTitle>
            <CardDescription>Cumulative topic resolution trajectory</CardDescription>
          </CardHeader>
          <CardContent className="px-0 h-[400px]">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="timestamp" axisLine={false} tickLine={false} fontSize={10} fontWeight={900} tick={{ fill: 'rgba(255,255,255,0.4)' }} />
                  <YAxis axisLine={false} tickLine={false} fontSize={10} tick={{ fill: 'rgba(255,255,255,0.4)' }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#02040a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px' }}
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

        <Card className="lg:col-span-2 p-10 border-white/5 bg-white/[0.02] backdrop-blur-3xl hover:border-white/10 transition-all group">
          <CardHeader className="px-0 pt-0">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-3xl font-black">Stress Intensity Pulse</CardTitle>
                <CardDescription>Relative workload pressure across active modules</CardDescription>
              </div>
              <Zap className="h-8 w-8 text-primary opacity-20" />
            </div>
          </CardHeader>
          <CardContent className="px-0 h-[450px]">
            {stressData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stressData} layout="vertical" margin={{ left: 50, right: 50, top: 10, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    width={140} 
                    fontSize={11}
                    fontWeight={900}
                    tick={{ fill: 'white' }}
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-[#02040a] p-4 border border-white/10 shadow-2xl rounded-2xl flex flex-col gap-2 min-w-[220px]">
                            <p className="font-black text-white text-sm border-b border-white/5 pb-2 mb-1">{data.name}</p>
                            <div className="flex justify-between items-center gap-4">
                              <span className="text-[10px] font-black uppercase text-white/40 tracking-widest">Pressure Status</span>
                              <span className="font-black text-xs px-2 py-0.5 rounded-full bg-white/5" style={{ color: data.color }}>{data.label}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black uppercase text-white/40 tracking-widest">Intensity Score</span>
                              <span className="font-black text-white">{data.stress}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black uppercase text-white/40 tracking-widest">Horizon</span>
                              <span className="font-bold text-white/60">{data.daysLeft} Days</span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="stress" radius={[0, 6, 6, 0]} barSize={28}>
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

function MetricCard({ label, value, icon, variant }: any) {
  const variants: any = {
    primary: "border-primary/20 bg-primary/5 text-primary",
    secondary: "border-cyan-500/20 bg-cyan-500/5 text-cyan-400",
    destructive: "border-destructive/20 bg-destructive/5 text-destructive",
  };

  return (
    <Card className={cn(
      "p-8 border-white/5 bg-white/[0.02] backdrop-blur-3xl transition-all duration-500 hover:-translate-y-1 hover:border-white/10",
      variants[variant]
    )}>
      <div className="flex items-center gap-5">
        <div className="p-4 rounded-2xl bg-black/40 border border-white/5 text-current shadow-2xl">
          {icon}
        </div>
        <div className="space-y-0.5">
          <p className="text-[10px] font-black uppercase tracking-[0.4em] opacity-40">{label}</p>
          <h3 className="text-3xl font-black text-white tracking-tighter">{value}</h3>
        </div>
      </div>
    </Card>
  );
}

function EmptyState({ icon, message }: { icon: React.ReactNode, message: string }) {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center opacity-20">
      <div className="mb-6">{icon}</div>
      <p className="font-black uppercase tracking-widest text-xs">{message}</p>
    </div>
  );
}
