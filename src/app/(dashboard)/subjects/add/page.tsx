"use client";

import { useState } from "react";
import { useUser, useFirestore } from "@/firebase";
import { collection, addDoc, Timestamp } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, Loader2 } from "lucide-react";

export default function AddSubjectPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    total_topics: "",
    difficulty: "3",
    exam_date: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !firestore) return;

    setLoading(true);
    try {
      const subjectsRef = collection(firestore, "users", user.uid, "subjects");
      await addDoc(subjectsRef, {
        name: formData.name,
        total_topics: parseInt(formData.total_topics),
        completed_topics: 0,
        difficulty: parseInt(formData.difficulty),
        exam_date: formData.exam_date,
        backlog_topics: 0,
        userId: user.uid,
        last_update: Timestamp.now()
      });

      toast({
        title: "Subject added",
        description: `${formData.name} has been added to your list.`,
      });
      router.push("/dashboard");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-2xl mx-auto">
      <Card className="shadow-lg border-primary/5">
        <CardHeader className="space-y-1">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <BookOpen className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl font-headline">New Subject</CardTitle>
          </div>
          <CardDescription>Enter the details of the subject you want to prepare for</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Subject Name</Label>
              <Input 
                id="name" 
                placeholder="e.g. Mathematics II" 
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required 
              />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="topics">Total Topics</Label>
                <Input 
                  id="topics" 
                  type="number" 
                  min="1"
                  placeholder="Total chapters/units" 
                  value={formData.total_topics}
                  onChange={(e) => setFormData({ ...formData, total_topics: e.target.value })}
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="difficulty">Difficulty Level</Label>
                <Select 
                  value={formData.difficulty} 
                  onValueChange={(val) => setFormData({ ...formData, difficulty: val })}
                >
                  <SelectTrigger id="difficulty">
                    <SelectValue placeholder="Select level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 - Very Easy</SelectItem>
                    <SelectItem value="2">2 - Easy</SelectItem>
                    <SelectItem value="3">3 - Moderate</SelectItem>
                    <SelectItem value="4">4 - Hard</SelectItem>
                    <SelectItem value="5">5 - Very Hard</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Exam Date</Label>
              <Input 
                id="date" 
                type="date" 
                value={formData.exam_date}
                onChange={(e) => setFormData({ ...formData, exam_date: e.target.value })}
                required 
              />
            </div>
          </CardContent>
          <CardFooter className="flex gap-4">
            <Button variant="outline" className="flex-1" type="button" onClick={() => router.back()}>Cancel</Button>
            <Button className="flex-1" type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : "Save Subject"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
