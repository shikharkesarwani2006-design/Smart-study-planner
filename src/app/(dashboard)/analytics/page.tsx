"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { getSubjects, Subject, calculateStress } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  ChartContainer, 
  ChartTooltip, 
  ChartTooltipContent, 
  ChartConfig 
} from "@/components/ui/chart";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  ResponsiveContainer, 
  Cell, 
  PieChart, 
  Pie, 
  Tooltip,
  Legend
} from "recharts";
import { BarChart3, PieChart as PieChartIcon } from "lucide-react";

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      getSubjects(user.uid)
        .then(setSubjects)
        .finally(() => setLoading(false));
    }
  }, [user]);

  if (loading) return <div className="p-8">Loading analytics...</div>;

  const completionData = subjects.map(s => ({
    name: s.name,
    progress: Math.round((s.completed_topics / s.total_topics) * 100),
  }));

  const stressData = subjects.map(s => ({
    name: s.name,
    stress: parseFloat(calculateStress(s).toFixed(1)),
  }));

  const chartConfig: ChartConfig = {
    progress: { label: "Progress (%)", color: "hsl(var(--primary))" },
    stress: { label: "Stress Level", color: "hsl(var(--destructive))" },
  };

  return (
    <div className="p-6 md:p-8 flex flex-col gap-8 max-w-6xl mx-auto">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold font-headline">Preparation Analytics</h1>
        <p className="text-muted-foreground">Visualize your data to optimize your study patterns.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="shadow-sm border-primary/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-headline">
              <BarChart3 className="h-5 w-5 text-primary" />
              Subject Completion (%)
            </CardTitle>
            <CardDescription>Comparison of progress across all subjects</CardDescription>
          </CardHeader>
          <CardContent className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={completionData} layout="vertical" margin={{ left: 40, right: 30 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  axisLine={false} 
                  tickLine={false} 
                  width={100} 
                  fontSize={12}
                />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white p-2 border rounded shadow-sm text-xs">
                          <p className="font-bold">{payload[0].payload.name}</p>
                          <p className="text-primary">{payload[0].value}% Complete</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="progress" radius={[0, 4, 4, 0]}>
                  {completionData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.progress >= 70 ? "hsl(var(--secondary))" : entry.progress >= 40 ? "hsl(var(--primary))" : "hsl(var(--destructive))"} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-primary/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-headline">
              <PieChartIcon className="h-5 w-5 text-primary" />
              Stress Intensity Comparison
            </CardTitle>
            <CardDescription>Identify your most taxing subjects</CardDescription>
          </CardHeader>
          <CardContent className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stressData}
                  dataKey="stress"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={120}
                  label={({ name, stress }) => stress > 0 ? `${name}: ${stress}` : ""}
                  fontSize={10}
                >
                  {stressData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={`hsl(${200 + index * 40}, 70%, 50%)`} 
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}