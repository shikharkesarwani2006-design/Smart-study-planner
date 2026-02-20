"use client";

import React, { useState, useRef, useEffect } from "react";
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
  Workflow,
  ChevronRight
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

  // Robust Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTo({
          top: scrollContainer.scrollHeight,
          behavior: 'smooth'
        });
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
    coach: { icon: ShieldAlert, label: "Strict Coach", color: "text-destructive", bg: "bg-destructive/10", avatarBg: "bg-destructive" },
    mentor: { icon: HeartHandshake, label: "Friendly Mentor", color: "text-emerald-600", bg: "bg-emerald-50", avatarBg: "bg-emerald-600" },
    planner: { icon: Workflow, label: "Strategic Planner", color: "text-primary", bg: "bg-primary/10", avatarBg: "bg-primary" },
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto h-[calc(100vh-140px)] flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-black border-primary/20 bg-primary/5 text-primary">
              Advanced Mentorship
            </Badge>
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              <Zap className="h-3 w-3 text-primary animate-pulse" />
              Neural Channel Active
            </div>
          </div>
          <h1 className="text-4xl font-black font-headline tracking-tighter text-slate-900 dark:text-slate-50">AI Assistant</h1>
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
              <div className={cn("p-2.5 rounded-xl shadow-lg transition-all duration-300", personalityConfig[personality].bg)}>
                {React.createElement(personalityConfig[personality].icon, { className: cn("h-5 w-5", personalityConfig[personality].color) })}
              </div>
              <div>
                <CardTitle className="text-base font-black font-headline">{personalityConfig[personality].label}</CardTitle>
                <div className="flex items-center gap-1.5">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-70 italic">Optimizing Path...</span>
                </div>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 p-0 overflow-hidden relative">
          <ScrollArea ref={scrollRef} className="h-full">
            <div className="flex flex-col gap-8 max-w-3xl mx-auto p-6 pb-12">
              {messagesLoading ? (
                <div className="flex flex-col items-center justify-center py-32 gap-4">
                  <Loader2 className="h-8 w-8 text-primary animate-spin" />
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Syncing History</span>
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
                        "h-10 w-10 rounded-2xl shadow-lg shrink-0 transition-all group-hover:scale-110",
                        msg.role === "assistant" ? personalityConfig[personality].avatarBg : "bg-slate-100 dark:bg-slate-800"
                      )}>
                        {msg.role === "assistant" ? (
                          <div className="flex items-center justify-center w-full h-full text-white">
                            {React.createElement(personalityConfig[personality].icon, { className: "h-5 w-5" })}
                          </div>
                        ) : (
                          <div className="flex items-center justify-center w-full h-full text-slate-500">
                            <UserIcon className="h-5 w-5" />
                          </div>
                        )}
                      </Avatar>
                      
                      <div className={cn(
                        "flex flex-col gap-2 max-w-[80%]",
                        msg.role === "user" ? "items-end" : "items-start"
                      )}>
                        <div className={cn(
                          "p-4 md:p-5 rounded-[2rem] text-sm font-medium leading-relaxed shadow-sm whitespace-pre-wrap border border-transparent",
                          msg.role === "user" 
                            ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 rounded-tr-none" 
                            : "bg-muted/40 dark:bg-slate-800 rounded-tl-none border-border/10"
                        )}>
                          {msg.content}
                        </div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground opacity-40 px-2">
                          {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Synchronizing'}
                        </span>
                      </div>
                    </div>
                  ))}
                  {isTyping && (
                    <div className="flex gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                      <Avatar className={cn(
                        "h-10 w-10 rounded-2xl shadow-lg shrink-0",
                        personalityConfig[personality].avatarBg
                      )}>
                        <div className="flex items-center justify-center w-full h-full text-white">
                          {React.createElement(personalityConfig[personality].icon, { className: "h-5 w-5" })}
                        </div>
                      </Avatar>
                      <div className="bg-muted/40 dark:bg-slate-800 p-4 md:p-5 rounded-[2rem] rounded-tl-none flex flex-col gap-3 min-w-[140px]">
                        <div className="flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
                          <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
                          <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce" />
                        </div>
                        <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Synthesizing Advice...</span>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-32 text-center space-y-6 opacity-40">
                  <div className="p-10 bg-slate-50 dark:bg-slate-800 rounded-full ring-4 ring-slate-50/50">
                    <MessageSquare className="h-16 w-16 text-muted-foreground" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-2xl font-black font-headline text-slate-900 dark:text-slate-50">Strategic Uplink Ready</h3>
                    <p className="text-sm font-medium max-w-xs mx-auto text-muted-foreground">
                      Choose your mentorship style above and begin your context-aware consultation.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>

        <CardFooter className="p-4 bg-slate-50/50 dark:bg-slate-800/50 border-t border-border/50">
          <form onSubmit={handleSend} className="flex gap-3 w-full max-w-4xl mx-auto relative group">
            <Input 
              placeholder={`Query your ${personalityConfig[personality].label.toLowerCase()}...`} 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isTyping}
              className="h-14 rounded-2xl bg-white dark:bg-slate-900 border-none shadow-inner pl-6 pr-14 font-medium focus-visible:ring-primary/20 focus-visible:ring-4 transition-all"
            />
            <Button 
              type="submit" 
              disabled={!input.trim() || isTyping}
              className={cn(
                "absolute right-1 top-1 h-12 w-12 rounded-xl shadow-xl transition-all hover:scale-105 active:scale-95",
                personality === 'coach' ? "bg-destructive hover:bg-destructive shadow-destructive/20" : personality === 'mentor' ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20" : "bg-primary shadow-primary/20"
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
