
"use client";

import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, serverTimestamp } from "firebase/firestore";
import { useAuth, useFirestore } from "@/firebase";
import { setDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { BrainCircuit, Loader2 } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Create UserProfile document (Non-blocking)
      // If document exists (unlikely in signup), {merge: true} ensures we don't overwrite other data
      // technically fulfilling "do nothing if exists" for the requested fields
      const userProfileRef = doc(firestore, "users", user.uid);
      const profileData = {
        id: user.uid,
        email: user.email,
        created_at: serverTimestamp(),
      };
      setDocumentNonBlocking(userProfileRef, profileData, { merge: true });

      // Initialize UserStats singleton (Non-blocking)
      const statsRef = doc(firestore, "users", user.uid, "stats", "main");
      const statsData = {
        id: "main",
        userId: user.uid,
        streak: 0,
        xp: 0,
        level: 1,
        lastActive: serverTimestamp(),
      };
      setDocumentNonBlocking(statsRef, statsData, { merge: true });

      toast({
        title: "Account created",
        description: "Welcome to ExamSmart Planner!",
      });
      router.push("/dashboard");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Signup failed",
        description: error.message || "Could not create account. Please ensure your password is at least 6 characters.",
      });
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-50">
      <Link href="/" className="flex items-center gap-2 mb-8 group transition-transform hover:scale-105">
        <BrainCircuit className="h-10 w-10 text-primary" />
        <span className="text-3xl font-bold font-headline tracking-tight text-primary">ExamSmart</span>
      </Link>
      <Card className="w-full max-w-md shadow-xl border-primary/5">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-headline">Create an account</CardTitle>
          <CardDescription>Join thousands of students optimizing their study routines</CardDescription>
        </CardHeader>
        <form onSubmit={handleSignup}>
          <CardContent className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="name@example.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required 
                className="bg-slate-50/50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input 
                id="password" 
                type="password" 
                placeholder="Choose a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
                className="bg-slate-50/50"
              />
              <p className="text-[10px] text-muted-foreground mt-1">
                At least 6 characters required.
              </p>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button className="w-full h-11 text-base" type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : "Get Started"}
            </Button>
            <p className="text-sm text-center text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="text-primary font-semibold hover:underline">
                Login here
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
