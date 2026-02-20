"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/firebase";
import { Button } from "@/components/ui/button";
import { BookOpen, BarChart3, BrainCircuit } from "lucide-react";
import Link from "next/link";

export default function LandingPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push("/dashboard");
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading) return null;

  return (
    <div className="flex flex-col min-h-screen">
      <header className="px-4 lg:px-6 h-16 flex items-center border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <Link className="flex items-center justify-center" href="/">
          <BrainCircuit className="h-6 w-6 text-primary" />
          <span className="ml-2 text-xl font-bold font-headline text-primary">ExamSmart</span>
        </Link>
        <nav className="ml-auto flex gap-4 sm:gap-6">
          <Link href="/login">
            <Button variant="ghost">Login</Button>
          </Link>
          <Link href="/signup">
            <Button>Sign Up</Button>
          </Link>
        </nav>
      </header>
      <main className="flex-1">
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48 px-4 bg-gradient-to-b from-white to-slate-50">
          <div className="container mx-auto">
            <div className="flex flex-col items-center space-y-4 text-center">
              <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl lg:text-6xl/none font-headline">
                  Master Your Exams with <span className="text-primary">ExamSmart</span>
                </h1>
                <p className="mx-auto max-w-[700px] text-muted-foreground md:text-xl">
                  Personalized study plans, stress tracking, and intelligent task generation to help you succeed in every subject.
                </p>
              </div>
              <div className="space-x-4">
                <Link href="/signup">
                  <Button size="lg" className="px-8 h-12">Get Started Free</Button>
                </Link>
                <Link href="/login">
                  <Button size="lg" variant="outline" className="px-8 h-12">View Dashboard</Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
        <section className="w-full py-12 md:py-24 lg:py-32 bg-white">
          <div className="container mx-auto px-4 md:px-6">
            <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col items-center space-y-4 text-center p-6 rounded-xl border bg-slate-50/50">
                <div className="p-3 bg-primary/10 rounded-full text-primary">
                  <BookOpen className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-bold font-headline">Subject Management</h3>
                <p className="text-muted-foreground">Keep track of all your subjects, topics, and exam dates in one place.</p>
              </div>
              <div className="flex flex-col items-center space-y-4 text-center p-6 rounded-xl border bg-slate-50/50">
                <div className="p-3 bg-secondary/10 rounded-full text-secondary">
                  <BrainCircuit className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-bold font-headline">Daily Study Plans</h3>
                <p className="text-muted-foreground">AI-powered daily tasks based on urgency and topic difficulty.</p>
              </div>
              <div className="flex flex-col items-center space-y-4 text-center p-6 rounded-xl border bg-slate-50/50">
                <div className="p-3 bg-primary/10 rounded-full text-primary">
                  <BarChart3 className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-bold font-headline">Visual Analytics</h3>
                <p className="text-muted-foreground">Track your progress and stress levels with beautiful, interactive charts.</p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t bg-slate-50">
        <p className="text-xs text-muted-foreground">© 2024 ExamSmart Planner. All rights reserved.</p>
        <nav className="sm:ml-auto flex gap-4 sm:gap-6">
          <Link className="text-xs hover:underline underline-offset-4" href="#">Terms of Service</Link>
          <Link className="text-xs hover:underline underline-offset-4" href="#">Privacy</Link>
        </nav>
      </footer>
    </div>
  );
}
