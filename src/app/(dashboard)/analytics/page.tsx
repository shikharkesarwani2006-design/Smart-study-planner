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
  CheckCircle2,
  Cpu,
  Orbit
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export default function AnalyticsPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const subjectsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, "users", user.uid, "subjects");
  }, [firestore, user]);

  const { data: subjects, isLoading } = useCollection(subjectsQuery);

  if (isLoading) return (
    <div className="p-12 space-y-10 max-w-7xl mx-auto">
      <div className="h-12 w-64 bg-white/5 animate-pulse rounded-2xl" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[1, 2, 3].map(i => <div key={i} className="h-36 bg-white/5 animate-pulse rounded-3xl" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {[1, 2].map(i => <div key={i} className="h-[450px] bg-white/5 animate-pulse rounded-[48px]" />)}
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
    <div className="max-w-[1600px] mx-auto flex flex-col gap-16 pb-20">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="px-5 py-1.5 text-[10px] uppercase tracking-[0.5em] font-black border-primary/20 bg-primary/5 text-primary rounded-full">
            Data Synthesis Layer
          </Badge>
          <div className="h-px w-20 bg-primary/20" />
        </div>
        <h1 className="text-6xl md:text-7xl font-black font-headline tracking-tighter text-white">Neural Analytics</h1>
        <p className="text-muted-foreground/60 text-xl font-medium max-w-3xl leading-relaxed">
          High-fidelity intelligence synthesis across all active operational academic modules and topic resolution trajectories.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <Card className="p-12 border-white/5 bg-white/[0.02] backdrop-blur-3xl hover-lift rounded-[48px] group">
          <CardHeader className="px-0 pt-0 mb-8">
            <div className="flex items-center gap-4 mb-3">
              <Cpu className="h-6 w-6 text-primary/40" />
              <CardTitle className="text-3xl font-black tracking-tighter">Module Mastery</CardTitle>
            </div>
            <CardDescription className="text-lg">Preparation percentage per registered neural node.</CardDescription>
          </CardHeader>
          <CardContent className="px-0 h-[450px]">
            {completionData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={completionData} margin={{ top: 10, right: 0, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    fontSize={11} 
                    fontWeight={900}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                    tick={{ fill: 'rgba(255,255,255,0.3)' }}
                  />
                  <YAxis axisLine={false} tickLine={false} fontSize={11} tick={{ fill: 'rgba(255,255,255,0.3)' }} domain={[0, 100]} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                    contentStyle={{ backgroundColor: '#02040a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '16px' }}
                  />
                  <Bar dataKey="percentage" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={<BarChart3 className="h-16 w-16" />} message="No data for mastery analysis" />
            )}
          </CardContent>
        </Card>

        <Card className="p-12 border-white/5 bg-white/[0.02] backdrop-blur-3xl hover-lift rounded-[48px] group">
          <CardHeader className="px-0 pt-0 mb-8">
            <div className="flex items-center gap-4 mb-3">
              <Activity className="h-6 w-6 text-cyan-400/40" />
              <CardTitle className="text-3xl font-black tracking-tighter">Sync Momentum</CardTitle>
            </div>
            <CardDescription className="text-lg">Cumulative resolution trajectory of topic data bits.</CardDescription>
          </CardHeader>
          <CardContent className="px-0 h-[450px]">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                  <XAxis dataKey="timestamp" axisLine={false} tickLine={false} fontSize={11} fontWeight={900} tick={{ fill: 'rgba(255,255,255,0.3)' }} />
                  <YAxis axisLine={false} tickLine={false} fontSize={11} tick={{ fill: 'rgba(255,255,255,0.3)' }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#02040a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '16px' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="completed" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={5} 
                    fillOpacity={1} 
                    fill="url(#colorCompleted)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={<Activity className="h-16 w-16" />} message="No activity recorded for trend analysis" />
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 p-16 border-white/5 bg-white/[0.02] backdrop-blur-3xl hover-lift rounded-[48px] group">
          <CardHeader className="px-0 pt-0 mb-10">
            <div className="flex items-center justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-4">
                  <Zap className="h-6 w-6 text-orange-400/60" />
                  <CardTitle className="text-4xl font-black tracking-tighter">Structural Pressure Intensity</CardTitle>
                </div>
                <CardDescription className="text-xl">Deterministic workload pressure distribution across active modules.</CardDescription>
              </div>
              <Orbit className="h-12 w-12 text-primary opacity-20 animate-spin-slow" />
            </div>
          </CardHeader>
          <CardContent className="px-0 h-[500px]">
            {stressData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stressData} layout="vertical" margin={{ left: 60, right: 60, top: 10, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.03)" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    width={180} 
                    fontSize={14}
                    fontWeight={900}
                    tick={{ fill: 'white' }}
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-[#02040a] p-6 border border-white/10 shadow-3xl rounded-[32px] flex flex-col gap-4 min-w-[280px]">
                            <p className="font-black text-white text-lg border-b border-white/10 pb-3 mb-1 tracking-tight">{data.name}</p>
                            <div className="flex justify-between items-center gap-6">
                              <span className="text-[11px] font-black uppercase text-white/30 tracking-[0.4em]">Pressure Status</span>
                              <Badge variant="outline" className="font-black text-[10px] px-3 py-1 rounded-xl border-white/10 bg-white/5 uppercase tracking-widest" style={{ color: data.color }}>{data.label}</Badge>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[11px] font-black uppercase text-white/30 tracking-[0.4em]">Intensity Index</span>
                              <span className="font-black text-white text-lg">{data.stress}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[11px] font-black uppercase text-white/30 tracking-[0.4em]">Time Horizon</span>
                              <span className="font-bold text-white/60">{data.daysLeft} Cycles</span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="stress" radius={[0, 8, 8, 0]} barSize={36}>
                    {stressData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={<Calendar className="h-16 w-16" />} message="Initialize subjects for pressure analysis" />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MetricCard({ label, value, icon, variant }: any) {
  const variants: any = {
    primary: "border-primary/20 bg-primary/5 text-primary shadow-primary/5",
    secondary: "border-cyan-500/20 bg-cyan-500/5 text-cyan-400 shadow-cyan-500/5",
    destructive: "border-destructive/20 bg-destructive/5 text-destructive shadow-destructive/5",
  };

  return (
    <Card className={cn(
      "p-10 border-white/5 bg-white/[0.02] backdrop-blur-3xl transition-all duration-500 hover:-translate-y-2 hover:border-white/20 shadow-2xl rounded-[40px]",
      variants[variant]
    )}>
      <div className="flex items-center gap-8">
        <div className="p-5 rounded-2xl bg-black/60 border border-white/10 text-current shadow-3xl group-hover:rotate-6 transition-all">
          {icon}
        </div>
        <div className="space-y-1">
          <p className="text-[11px] font-black uppercase tracking-[0.5em] opacity-30">{label}</p>
          <h3 className="text-4xl font-black text-white tracking-tighter">{value}</h3>
        </div>
      </div>
    </Card>
  );
}

function EmptyState({ icon, message }: { icon: React.ReactNode, message: string }) {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center opacity-20 space-y-8">
      <div className="animate-float">{icon}</div>
      <p className="font-black uppercase tracking-[0.5em] text-[10px]">{message}</p>
    </div>
  );
}