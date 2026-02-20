"use client";

import { useState, useRef, useEffect } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase, addDocumentNonBlocking } from "@/firebase";
import { collection, query, orderBy, serverTimestamp } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Send, 
  Bot, 
  User as UserIcon, 
  Loader2, 
  Sparkles,
  MessageSquare,
  Zap,
  ShieldAlert,
  HeartHandshake,
  Workflow
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { chatWithAssistant } from "@/ai/flows/chat-with-assistant";
import { calculateStress, calculateDaysLeft } from "@/lib/db";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type PersonalityMode = 'coach' | 'mentor' | 'planner';

export default function AiAssistantPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [personality, setPersonality] = useState<PersonalityMode>('mentor');
  const scrollRef = useRef<HTMLDivElement>(null);

  const messagesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, "users", user.uid, "chat"),
      orderBy("timestamp", "asc")
    );
  }, [firestore, user]);

  const subjectsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, "users", user.uid, "subjects");
  }, [firestore, user]);

  const { data: messages, isLoading: messagesLoading } = useCollection(messagesQuery);
  const { data: subjects } = useCollection(subjectsQuery);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages, isTyping]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !user || !firestore || isTyping) return;

    const userMessage = input.trim();
    setInput("");
    setIsTyping(true);

    const chatRef = collection(firestore, "users", user.uid, "chat");
    
    // 1. Save user message to Firestore
    addDocumentNonBlocking(chatRef, {
      userId: user.uid,
      role: "user",
      content: userMessage,
      timestamp: serverTimestamp(),
    });

    try {
      // 2. Prepare context for Gemini
      const subjectContext = (subjects || []).map(s => ({
        name: s.name,
        completionPercentage: Math.round(((s.completed_topics || 0) / (s.total_topics || 1)) * 100),
        stressLevel: parseFloat(calculateStress(s).toFixed(1)),
        daysLeft: calculateDaysLeft(s.exam_date),
      }));

      // 3. Prepare recent history (last 10 messages)
      const recentHistory = (messages || []).slice(-10).map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }));

      // 4. Call Genkit Flow with personality and full context
      const response = await chatWithAssistant({
        message: userMessage,
        subjects: subjectContext,
        personality: personality,
        history: recentHistory,
      });

      // 5. Save assistant response to Firestore
      addDocumentNonBlocking(chatRef, {
        userId: user.uid,
        role: "assistant",
        content: response.text,
        timestamp: serverTimestamp(),
      });
    } catch (error: any) {
      console.error("AI Assistant Error:", error);
      toast({
        variant: "destructive",
        title: "Neural Channel Failure",
        description: "The assistant encountered a processing error. Please retry.",
      });
    } finally {
      setIsTyping(false);
    }
  };

  const personalityConfig = {
    coach: { icon: ShieldAlert, label: "Strict Coach", color: "text-destructive", bg: "bg-destructive/10" },
    mentor: { icon: HeartHandshake, label: "Friendly Mentor", color: "text-emerald-600", bg: "bg-emerald-50" },
    planner: { icon: Workflow, label: "Strategic Planner", color: "text-primary", bg: "bg-primary/10" },
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto h-[calc(100vh-140px)] flex flex-col gap-6 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-black border-primary/20 bg-primary/5 text-primary">
              Advanced Mentorship
            </Badge>
            <div className="flex items-center gap-1 text-xs font-bold text-muted-foreground">
              <Zap className="h-3 w-3 text-primary animate-pulse" />
              Cognitive Context Active
            </div>
          </div>
          <h1 className="text-4xl font-black font-headline tracking-tighter text-slate-900 dark:text-slate-50">AI Study Assistant</h1>
        </div>

        <Tabs 
          value={personality} 
          onValueChange={(val) => setPersonality(val as PersonalityMode)}
          className="bg-muted p-1 rounded-2xl"
        >
          <TabsList className="grid grid-cols-3 bg-transparent h-10 w-[360px]">
            <TabsTrigger value="coach" className="rounded-xl text-[10px] font-black uppercase tracking-widest gap-2">
              <ShieldAlert className="h-3 w-3" />
              Coach
            </TabsTrigger>
            <TabsTrigger value="mentor" className="rounded-xl text-[10px] font-black uppercase tracking-widest gap-2">
              <HeartHandshake className="h-3 w-3" />
              Mentor
            </TabsTrigger>
            <TabsTrigger value="planner" className="rounded-xl text-[10px] font-black uppercase tracking-widest gap-2">
              <Workflow className="h-3 w-3" />
              Planner
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden border-none shadow-2xl bg-white dark:bg-slate-900 ring-1 ring-slate-100 dark:ring-slate-800">
        <CardHeader className="border-b border-border/50 bg-slate-50/50 dark:bg-slate-800/50 py-4 px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={cn("p-2 rounded-xl shadow-lg transition-all", personalityConfig[personality].bg)}>
                {React.createElement(personalityConfig[personality].icon, { className: cn("h-5 w-5", personalityConfig[personality].color) })}
              </div>
              <div>
                <CardTitle className="text-base font-black font-headline">{personalityConfig[personality].label}</CardTitle>
                <div className="flex items-center gap-1.5">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Synchronized Path</span>
                </div>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 p-0 overflow-hidden relative">
          <ScrollArea ref={scrollRef} className="h-full p-6">
            <div className="flex flex-col gap-6 max-w-3xl mx-auto pb-6">
              {messagesLoading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="h-8 w-8 text-primary animate-spin" />
                </div>
              ) : messages && messages.length > 0 ? (
                <>
                  {messages.map((msg) => (
                    <div 
                      key={msg.id} 
                      className={cn(
                        "flex gap-4 group animate-in fade-in slide-in-from-bottom-2 duration-300",
                        msg.role === "user" ? "flex-row-reverse" : "flex-row"
                      )}
                    >
                      <Avatar className={cn(
                        "h-9 w-9 rounded-xl shadow-md shrink-0 transition-colors",
                        msg.role === "assistant" ? (personality === 'coach' ? "bg-destructive text-destructive-foreground" : personality === 'mentor' ? "bg-emerald-600 text-white" : "bg-primary text-primary-foreground") : "bg-muted"
                      )}>
                        {msg.role === "assistant" ? (
                          <div className="flex items-center justify-center w-full h-full">
                            {React.createElement(personalityConfig[personality].icon, { className: "h-5 w-5" })}
                          </div>
                        ) : (
                          <div className="flex items-center justify-center w-full h-full text-muted-foreground">
                            <UserIcon className="h-5 w-5" />
                          </div>
                        )}
                      </Avatar>
                      
                      <div className={cn(
                        "flex flex-col gap-1.5 max-w-[85%]",
                        msg.role === "user" ? "items-end" : "items-start"
                      )}>
                        <div className={cn(
                          "p-4 rounded-2xl text-sm font-medium leading-relaxed shadow-sm whitespace-pre-wrap",
                          msg.role === "user" 
                            ? "bg-slate-900 text-white dark:bg-slate-50 dark:text-slate-900 rounded-tr-none" 
                            : "bg-muted/50 dark:bg-slate-800 rounded-tl-none border border-border/20"
                        )}>
                          {msg.content}
                        </div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground opacity-50 px-1">
                          {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Syncing...'}
                        </span>
                      </div>
                    </div>
                  ))}
                  {isTyping && (
                    <div className="flex gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                      <Avatar className={cn(
                        "h-9 w-9 rounded-xl shadow-md shrink-0",
                        personality === 'coach' ? "bg-destructive text-destructive-foreground" : personality === 'mentor' ? "bg-emerald-600 text-white" : "bg-primary text-primary-foreground"
                      )}>
                        <div className="flex items-center justify-center w-full h-full">
                          {React.createElement(personalityConfig[personality].icon, { className: "h-5 w-5" })}
                        </div>
                      </Avatar>
                      <div className="bg-muted/50 dark:bg-slate-800 p-4 rounded-2xl rounded-tl-none border border-border/20 flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        <span className="text-xs font-black text-muted-foreground uppercase tracking-widest">Synthesizing Strategy...</span>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 opacity-40">
                  <div className="p-8 bg-slate-50 dark:bg-slate-800 rounded-full">
                    <MessageSquare className="h-12 w-12 text-muted-foreground" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-black font-headline text-slate-900 dark:text-slate-50">Channel Open</h3>
                    <p className="text-sm font-medium max-w-xs mx-auto">
                      Choose your mentorship style above and begin your strategic uplink.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>

        <CardFooter className="p-4 bg-slate-50/50 dark:bg-slate-800/50 border-t border-border/50">
          <form onSubmit={handleSend} className="flex gap-3 w-full max-w-4xl mx-auto">
            <Input 
              placeholder={`Query your ${personalityConfig[personality].label.toLowerCase()}...`} 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isTyping}
              className="h-12 rounded-xl bg-white dark:bg-slate-900 border-none shadow-inner font-medium focus-visible:ring-primary"
            />
            <Button 
              type="submit" 
              disabled={!input.trim() || isTyping}
              className={cn(
                "h-12 w-12 rounded-xl shadow-xl transition-all hover:scale-105",
                personality === 'coach' ? "bg-destructive hover:bg-destructive/90 shadow-destructive/20" : personality === 'mentor' ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20" : "bg-primary shadow-primary/20"
              )}
            >
              {isTyping ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}

