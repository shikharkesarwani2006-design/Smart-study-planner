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
    <div className="p-24 space-y-16 max-w-7xl mx-auto">
      <div className="h-16 w-80 bg-white/5 animate-pulse rounded-full" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
        {[1, 2, 3].map(i => <div key={i} className="h-48 bg-white/5 animate-pulse rounded-[48px]" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
        {[1, 2].map(i => <div key={i} className="h-[600px] bg-white/5 animate-pulse rounded-[64px]" />)}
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
    <div className="max-w-[1600px] mx-auto flex flex-col gap-24 py-16 px-8 pb-40">
      <div className="flex flex-col gap-8">
        <div className="flex items-center gap-6">
          <Badge variant="outline" className="px-6 py-2 text-[10px] uppercase tracking-[0.8em] font-black border-primary/20 bg-primary/5 text-primary rounded-full">
            Neural Synthesis
          </Badge>
          <div className="h-px w-32 bg-gradient-to-r from-primary/20 to-transparent" />
        </div>
        <h1 className="text-7xl md:text-[8rem] font-headline tracking-tighter text-white">Advanced <br /><span className="text-primary italic">Intelligence.</span></h1>
        <p className="text-muted-foreground/40 text-2xl font-medium max-w-4xl leading-relaxed">
          High-fidelity data visualization synthesized across all operational academic nodes and structural resolution trajectories.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
        <MetricCard 
          label="Mastery Rate" 
          value={safeSubjects.length > 0 ? `${Math.round(completionData.reduce((a, b) => a + b.percentage, 0) / safeSubjects.length)}%` : "0%"} 
          icon={<CheckCircle2 />} 
          variant="secondary" 
        />
        <MetricCard 
          label="Nodes Logged" 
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

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-16">
        <Card className="p-16 border-white/5 bg-white/[0.01] backdrop-blur-3xl hover-lift rounded-[64px] group shadow-3xl">
          <CardHeader className="px-0 pt-0 mb-12">
            <div className="flex items-center gap-6 mb-4">
              <Cpu className="h-8 w-8 text-primary/30" />
              <CardTitle className="text-4xl font-black tracking-tighter">Module Resolution</CardTitle>
            </div>
            <CardDescription className="text-xl font-medium text-muted-foreground/40">Resolution percentage per registered academic node.</CardDescription>
          </CardHeader>
          <CardContent className="px-0 h-[500px]">
            {completionData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={completionData} margin={{ top: 20, right: 20, left: -20, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.02)" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    fontSize={12} 
                    fontWeight={900}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                    tick={{ fill: 'rgba(255,255,255,0.2)' }}
                  />
                  <YAxis axisLine={false} tickLine={false} fontSize={12} tick={{ fill: 'rgba(255,255,255,0.2)' }} domain={[0, 100]} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                    contentStyle={{ backgroundColor: '#02040a', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '32px', padding: '24px', boxShadow: '0 40px 80px -20px rgba(0,0,0,0.8)' }}
                  />
                  <Bar dataKey="percentage" fill="hsl(var(--primary))" radius={[12, 12, 4, 4]} barSize={50} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={<BarChart3 className="h-24 w-24" />} message="No resolution data detected" />
            )}
          </CardContent>
        </Card>

        <Card className="p-16 border-white/5 bg-white/[0.01] backdrop-blur-3xl hover-lift rounded-[64px] group shadow-3xl">
          <CardHeader className="px-0 pt-0 mb-12">
            <div className="flex items-center gap-6 mb-4">
              <Activity className="h-8 w-8 text-emerald-400/30" />
              <CardTitle className="text-4xl font-black tracking-tighter">Operational Velocity</CardTitle>
            </div>
            <CardDescription className="text-xl font-medium text-muted-foreground/40">Cumulative resolution trajectory of curriculum data strings.</CardDescription>
          </CardHeader>
          <CardContent className="px-0 h-[500px]">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 20, right: 20, left: -20, bottom: 20 }}>
                  <defs>
                    <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.02)" />
                  <XAxis dataKey="timestamp" axisLine={false} tickLine={false} fontSize={12} fontWeight={900} tick={{ fill: 'rgba(255,255,255,0.2)' }} />
                  <YAxis axisLine={false} tickLine={false} fontSize={12} tick={{ fill: 'rgba(255,255,255,0.2)' }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#02040a', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '32px', padding: '24px' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="completed" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={6} 
                    fillOpacity={1} 
                    fill="url(#colorCompleted)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={<Activity className="h-24 w-24" />} message="No velocity trends identified" />
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-2 p-20 border-white/5 bg-white/[0.01] backdrop-blur-3xl hover-lift rounded-[64px] group shadow-3xl">
          <CardHeader className="px-0 pt-0 mb-16">
            <div className="flex items-center justify-between">
              <div className="space-y-6">
                <div className="flex items-center gap-6">
                  <Zap className="h-8 w-8 text-orange-400/40" />
                  <CardTitle className="text-5xl font-black tracking-tighter text-white">Structural Pressure Analysis</CardTitle>
                </div>
                <CardDescription className="text-2xl font-medium text-muted-foreground/40 max-w-2xl">Workload intensity distribution across active curriculum modules.</CardDescription>
              </div>
              <Orbit className="h-20 w-20 text-primary opacity-10 animate-spin-slow" />
            </div>
          </CardHeader>
          <CardContent className="px-0 h-[600px]">
            {stressData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stressData} layout="vertical" margin={{ left: 80, right: 80, top: 20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.02)" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    width={220} 
                    fontSize={16}
                    fontWeight={900}
                    tick={{ fill: 'white' }}
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-[#02040a] p-10 border border-white/5 shadow-3xl rounded-[48px] flex flex-col gap-8 min-w-[340px]">
                            <p className="font-black text-white text-2xl border-b border-white/5 pb-6 tracking-tighter">{data.name}</p>
                            <div className="space-y-6">
                              <div className="flex justify-between items-center gap-12">
                                <span className="text-[12px] font-black uppercase text-white/20 tracking-[0.5em]">Intensity Level</span>
                                <Badge variant="outline" className="font-black text-[10px] px-4 py-2 rounded-full border-white/5 bg-white/5 uppercase tracking-widest" style={{ color: data.color }}>{data.label}</Badge>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-[12px] font-black uppercase text-white/20 tracking-[0.5em]">Stress Index</span>
                                <span className="font-black text-white text-3xl tabular-nums">{data.stress}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-[12px] font-black uppercase text-white/20 tracking-[0.5em]">Time Window</span>
                                <span className="font-bold text-white/60 text-xl">{data.daysLeft} Cycles</span>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="stress" radius={[0, 16, 16, 0]} barSize={44}>
                    {stressData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={<Calendar className="h-24 w-24" />} message="Initialize modules for structural assessment" />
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
      "p-12 border-white/5 bg-white/[0.01] backdrop-blur-3xl transition-all duration-700 hover:-translate-y-3 hover:border-white/10 shadow-2xl rounded-[56px]",
      variants[variant]
    )}>
      <div className="flex items-center gap-10">
        <div className="p-6 rounded-3xl bg-black/60 border border-white/5 text-current shadow-2xl group-hover:rotate-6 transition-all">
          {icon}
        </div>
        <div className="space-y-2">
          <p className="text-[12px] font-black uppercase tracking-[0.6em] opacity-30">{label}</p>
          <h3 className="text-5xl font-black text-white tracking-tighter">{value}</h3>
        </div>
      </div>
    </Card>
  );
}

function EmptyState({ icon, message }: { icon: React.ReactNode, message: string }) {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center opacity-10 space-y-12">
      <div className="animate-float">{icon}</div>
      <p className="font-black uppercase tracking-[0.8em] text-[12px]">{message}</p>
    </div>
  );
}