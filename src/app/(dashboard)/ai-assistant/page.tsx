"use client";

import React, { useState, useRef, useEffect } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase, addDocumentNonBlocking } from "@/firebase";
import { collection, query, orderBy, serverTimestamp } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar } from "@/components/ui/avatar";
import { 
  Send, 
  User as UserIcon, 
  Loader2, 
  Sparkles,
  MessageSquare,
  Zap,
  ShieldAlert,
  HeartHandshake,
  Workflow,
  Cpu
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
    addDocumentNonBlocking(chatRef, {
      userId: user.uid,
      role: "user",
      content: userMessage,
      timestamp: serverTimestamp(),
    });
    try {
      const subjectContext = (subjects || []).map(s => ({
        name: s.name,
        completionPercentage: Math.round(((s.completed_topics || 0) / (s.total_topics || 1)) * 100),
        stressLevel: parseFloat(calculateStress(s).toFixed(1)),
        daysLeft: calculateDaysLeft(s.exam_date),
      }));
      const recentHistory = (messages || []).slice(-10).map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }));
      const response = await chatWithAssistant({
        message: userMessage,
        subjects: subjectContext,
        personality: personality,
        history: recentHistory,
      });
      addDocumentNonBlocking(chatRef, {
        userId: user.uid,
        role: "assistant",
        content: response.text,
        timestamp: serverTimestamp(),
      });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Latency Fault", description: "AI uplink interrupted. Recalibrate and retry." });
    } finally {
      setIsTyping(false);
    }
  };

  const personalityConfig = {
    coach: { icon: ShieldAlert, label: "Strict Coach", color: "text-red-400", bg: "bg-red-500/10", avatarBg: "bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]" },
    mentor: { icon: HeartHandshake, label: "Friendly Mentor", color: "text-emerald-400", bg: "bg-emerald-500/10", avatarBg: "bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]" },
    planner: { icon: Workflow, label: "Strategic Planner", color: "text-blue-400", bg: "bg-blue-500/10", avatarBg: "bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)]" },
  };

  return (
    <div className="max-w-[1200px] mx-auto h-[calc(100vh-180px)] flex flex-col gap-10 animate-in fade-in slide-in-from-bottom-4 duration-1000">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="px-4 py-1.5 text-[10px] uppercase tracking-[0.4em] font-black border-primary/20 bg-primary/5 text-primary rounded-full">
              Neural Uplink
            </Badge>
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-500/60">
              <Zap className="h-3.5 w-3.5 animate-pulse" />
              Sync Active
            </div>
          </div>
          <h1 className="text-5xl md:text-7xl font-black font-headline tracking-tighter text-white">AI Oracle</h1>
        </div>

        <Tabs 
          value={personality} 
          onValueChange={(val) => setPersonality(val as PersonalityMode)}
          className="glass-morphism p-1.5 rounded-[20px]"
        >
          <TabsList className="grid grid-cols-3 bg-transparent h-12 w-[420px]">
            <TabsTrigger value="coach" className="rounded-[16px] text-[10px] font-black uppercase tracking-widest gap-2 data-[state=active]:bg-red-500 data-[state=active]:text-white">
              <ShieldAlert className="h-4 w-4" />
              Coach
            </TabsTrigger>
            <TabsTrigger value="mentor" className="rounded-[16px] text-[10px] font-black uppercase tracking-widest gap-2 data-[state=active]:bg-emerald-500 data-[state=active]:text-white">
              <HeartHandshake className="h-4 w-4" />
              Mentor
            </TabsTrigger>
            <TabsTrigger value="planner" className="rounded-[16px] text-[10px] font-black uppercase tracking-widest gap-2 data-[state=active]:bg-blue-500 data-[state=active]:text-white">
              <Workflow className="h-4 w-4" />
              Planner
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden relative group">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent opacity-50 pointer-events-none" />
        
        <CardHeader className="border-b border-white/5 bg-white/[0.02] py-6 px-10 relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={cn("p-3 rounded-[16px] shadow-2xl transition-all duration-500", personalityConfig[personality].bg)}>
                {React.createElement(personalityConfig[personality].icon, { className: cn("h-6 w-6", personalityConfig[personality].color) })}
              </div>
              <div>
                <CardTitle className="text-xl text-white">{personalityConfig[personality].label}</CardTitle>
                <div className="flex items-center gap-2 mt-1">
                  <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/40 italic">Synthesizing Logic Gate...</span>
                </div>
              </div>
            </div>
            <Cpu className="h-8 w-8 text-primary opacity-10 animate-float" />
          </div>
        </CardHeader>

        <CardContent className="flex-1 p-0 overflow-hidden relative">
          <ScrollArea ref={scrollRef} className="h-full">
            <div className="flex flex-col gap-10 max-w-4xl mx-auto p-10 pb-20">
              {messagesLoading ? (
                <div className="flex flex-col items-center justify-center py-40 gap-6">
                  <Loader2 className="h-10 w-10 text-primary animate-spin" />
                  <span className="text-[10px] font-black uppercase tracking-[0.4em] text-primary/40">Syncing Neurons</span>
                </div>
              ) : messages && messages.length > 0 ? (
                <>
                  {messages.map((msg) => (
                    <div 
                      key={msg.id} 
                      className={cn(
                        "flex gap-6 group animate-in fade-in slide-in-from-bottom-4 duration-500",
                        msg.role === "user" ? "flex-row-reverse" : "flex-row"
                      )}
                    >
                      <Avatar className={cn(
                        "h-12 w-12 rounded-[18px] shrink-0 transition-transform group-hover:scale-110 duration-300",
                        msg.role === "assistant" ? personalityConfig[personality].avatarBg : "bg-white/10"
                      )}>
                        {msg.role === "assistant" ? (
                          <div className="flex items-center justify-center w-full h-full text-white">
                            {React.createElement(personalityConfig[personality].icon, { className: "h-6 w-6" })}
                          </div>
                        ) : (
                          <div className="flex items-center justify-center w-full h-full text-white/50">
                            <UserIcon className="h-6 w-6" />
                          </div>
                        )}
                      </Avatar>
                      
                      <div className={cn(
                        "flex flex-col gap-3 max-w-[75%]",
                        msg.role === "user" ? "items-end" : "items-start"
                      )}>
                        <div className={cn(
                          "p-6 rounded-[28px] text-base font-medium leading-relaxed glass-morphism whitespace-pre-wrap transition-all duration-300 hover:bg-white/[0.05]",
                          msg.role === "user" 
                            ? "bg-primary text-white shadow-[0_0_20px_rgba(14,165,233,0.2)] rounded-tr-none border-primary/20" 
                            : "bg-white/[0.03] text-white/90 rounded-tl-none border-white/5"
                        )}>
                          {msg.content}
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 px-3">
                          {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Synchronizing...'}
                        </span>
                      </div>
                    </div>
                  ))}
                  {isTyping && (
                    <div className="flex gap-6 animate-in fade-in duration-300">
                      <Avatar className={cn("h-12 w-12 rounded-[18px]", personalityConfig[personality].avatarBg)}>
                        <div className="flex items-center justify-center w-full h-full text-white">
                          {React.createElement(personalityConfig[personality].icon, { className: "h-6 w-6" })}
                        </div>
                      </Avatar>
                      <div className="glass-morphism p-6 rounded-[28px] rounded-tl-none border-white/5 min-w-[160px] flex flex-col gap-4">
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
                          <span className="h-2 w-2 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
                          <span className="h-2 w-2 bg-primary rounded-full animate-bounce" />
                        </div>
                        <span className="text-[10px] font-black text-primary/60 uppercase tracking-[0.2em]">Oracle Processing</span>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-40 text-center space-y-10 opacity-20">
                  <div className="p-12 glass-morphism rounded-full animate-pulse">
                    <MessageSquare className="h-20 w-20 text-primary" />
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-3xl font-black font-headline text-white tracking-tighter">Strategic Uplink Primed</h3>
                    <p className="text-lg font-medium max-w-sm mx-auto text-muted-foreground leading-relaxed">
                      Initialize neural interface by selecting a mentor style above.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>

        <CardFooter className="p-8 bg-black/40 backdrop-blur-3xl border-t border-white/5 relative z-10">
          <form onSubmit={handleSend} className="flex gap-4 w-full max-w-5xl mx-auto relative group">
            <Input 
              placeholder={`Transmit query to ${personalityConfig[personality].label.toLowerCase()}...`} 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isTyping}
              className="h-16 rounded-[20px] glass-morphism border-white/10 pl-8 pr-20 font-medium text-lg focus-visible:ring-primary/20 focus-visible:ring-offset-0 focus-visible:ring-4 transition-all"
            />
            <Button 
              type="submit" 
              disabled={!input.trim() || isTyping}
              className={cn(
                "absolute right-2 top-2 h-12 w-12 rounded-[16px] shadow-2xl transition-all hover:scale-105 active:scale-95",
                personality === 'coach' ? "bg-red-500 hover:bg-red-600 shadow-red-500/20" : personality === 'mentor' ? "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20" : "bg-primary shadow-primary/20"
              )}
            >
              {isTyping ? <Loader2 className="h-6 w-6 animate-spin" /> : <Send className="h-6 w-6" />}
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}
