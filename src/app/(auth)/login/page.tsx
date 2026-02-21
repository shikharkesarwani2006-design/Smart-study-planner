
"use client";

import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useAuth, useFirestore, setDocumentNonBlocking } from "@/firebase";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { BrainCircuit, Loader2 } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { doc, getDoc, serverTimestamp, collection, getDocs, writeBatch } from "firebase/firestore";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    
    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 1. Clear chat history for a fresh session on every login
      const chatRef = collection(firestore, "users", user.uid, "chat");
      const chatSnap = await getDocs(chatRef);
      if (!chatSnap.empty) {
        const batch = writeBatch(firestore);
        chatSnap.forEach((msgDoc) => {
          batch.delete(msgDoc.ref);
        });
        await batch.commit();
      }

      // 2. Ensure profile exists
      const userProfileRef = doc(firestore, "users", user.uid);
      const docSnap = await getDoc(userProfileRef);
      if (!docSnap.exists()) {
        setDocumentNonBlocking(userProfileRef, {
          id: user.uid,
          email: user.email,
          created_at: serverTimestamp(),
        }, { merge: true });
      }

      router.push("/dashboard");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Login failed",
        description: error.message || "Invalid credentials. Please check your email and password.",
      });
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background">
      <div className="w-full max-w-md space-y-12">
        <Link href="/" className="flex flex-col items-center gap-4 group">
          <div className="p-4 bg-primary rounded-3xl shadow-2xl shadow-primary/40 group-hover:scale-110 transition-all duration-500">
            <BrainCircuit className="h-10 w-10 text-primary-foreground" />
          </div>
          <span className="text-4xl font-black font-headline tracking-tighter text-foreground">ExamSmart</span>
        </Link>
        
        <Card className="shadow-2xl border-none bg-card/50 backdrop-blur-sm p-2">
          <CardHeader className="space-y-2 p-8 text-center">
            <CardTitle className="text-3xl font-black font-headline">Welcome back</CardTitle>
            <CardDescription className="text-base font-medium">Access your personal study workspace</CardDescription>
          </CardHeader>
          <form onSubmit={handleLogin}>
            <CardContent className="space-y-5 px-8 pt-0">
              <div className="space-y-2.5">
                <Label htmlFor="email" className="font-black uppercase text-[10px] tracking-widest text-muted-foreground">Email Address</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="scholar@university.edu" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required 
                  className="h-12 rounded-xl bg-background/50 font-medium"
                />
              </div>
              <div className="space-y-2.5">
                <Label htmlFor="password" title="Password" className="font-black uppercase text-[10px] tracking-widest text-muted-foreground">Security Password</Label>
                <Input 
                  id="password" 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required 
                  className="h-12 rounded-xl bg-background/50 font-medium"
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-6 p-8">
              <Button className="w-full h-14 rounded-2xl text-lg font-black shadow-xl shadow-primary/20" type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Authenticating
                  </>
                ) : "Enter Workspace"}
              </Button>
              <div className="flex flex-col items-center gap-2">
                <p className="text-sm text-muted-foreground font-medium">
                  New researcher?{" "}
                  <Link href="/signup" className="text-primary font-black hover:underline underline-offset-4">
                    Create your account
                  </Link>
                </p>
              </div>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
