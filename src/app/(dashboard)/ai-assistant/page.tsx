"use client";

import React, { useState, useRef, useEffect } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase, addDocumentNonBlocking } from "@/firebase";
import { collection, query, orderBy, serverTimestamp } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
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
  Cpu,
  BrainCircuit,
  Terminal,
  Activity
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
      toast({ 
        variant: "destructive", 
        title: "Link Fault", 
        description: "Neural uplink interrupted. Recalibrate and retry." 
      });
    } finally {
      setIsTyping(false);
    }
  };

  const personalityConfig = {
    coach: { 
      icon: ShieldAlert, 
      label: "Strict Coach", 
      color: "text-red-400", 
      bg: "bg-red-500/10", 
      avatarBg: "bg-gradient-to-br from-red-600 to-red-900 shadow-[0_0_20px_rgba(239,68,68,0.4)]" 
    },
    mentor: { 
      icon: HeartHandshake, 
      label: "Friendly Mentor", 
      color: "text-emerald-400", 
      bg: "bg-emerald-500/10", 
      avatarBg: "bg-gradient-to-br from-emerald-500 to-teal-800 shadow-[0_0_20px_rgba(16,185,129,0.4)]" 
    },
    planner: { 
      icon: Workflow, 
      label: "Strategic Planner", 
      color: "text-blue-400", 
      bg: "bg-blue-500/10", 
      avatarBg: "bg-gradient-to-br from-blue-600 to-indigo-900 shadow-[0_0_20px_rgba(37,99,235,0.4)]" 
    },
  };

  return (
    <div className="flex flex-col h-[calc(100vh-160px)] max-w-6xl mx-auto relative group">
      {/* AI Immersive Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-8 mb-12">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="px-5 py-1.5 text-[10px] uppercase tracking-[0.5em] font-black border-primary/20 bg-primary/5 text-primary rounded-full">
              Intelligence Protocol v3.0
            </Badge>
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500">
              <Activity className="h-3.5 w-3.5 animate-pulse" />
              Live Link
            </div>
          </div>
          <h1 className="text-5xl md:text-6xl font-black font-headline tracking-tighter text-white">AI Oracle</h1>
          <p className="text-muted-foreground/60 text-lg font-medium">Context-aware neural guidance system for academic operational excellence.</p>
        </div>

        <Tabs 
          value={personality} 
          onValueChange={(val) => setPersonality(val as PersonalityMode)}
          className="glass-morphism p-2 rounded-[28px] bg-black/40"
        >
          <TabsList className="grid grid-cols-3 bg-transparent h-12 w-[420px]">
            <TabsTrigger value="coach" className="rounded-[22px] text-[10px] font-black uppercase tracking-widest gap-2.5 data-[state=active]:bg-red-500 data-[state=active]:text-white transition-all duration-300">
              <ShieldAlert className="h-4 w-4" />
              Coach
            </TabsTrigger>
            <TabsTrigger value="mentor" className="rounded-[22px] text-[10px] font-black uppercase tracking-widest gap-2.5 data-[state=active]:bg-emerald-500 data-[state=active]:text-white transition-all duration-300">
              <HeartHandshake className="h-4 w-4" />
              Mentor
            </TabsTrigger>
            <TabsTrigger value="planner" className="rounded-[22px] text-[10px] font-black uppercase tracking-widest gap-2.5 data-[state=active]:bg-blue-500 data-[state=active]:text-white transition-all duration-300">
              <Workflow className="h-4 w-4" />
              Planner
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Main Chat Mainframe */}
      <div className="flex-1 flex flex-col glass-morphism rounded-[48px] overflow-hidden relative border-white/5 bg-black/40 shadow-3xl">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent pointer-events-none" />
        
        <ScrollArea ref={scrollRef} className="flex-1">
          <div className="flex flex-col gap-10 p-8 md:p-16 pb-36 max-w-4xl mx-auto">
            {messagesLoading ? (
              <div className="flex flex-col items-center justify-center py-48 gap-8 opacity-40">
                <Loader2 className="h-14 w-14 text-primary animate-spin" />
                <span className="text-[11px] font-black uppercase tracking-[0.5em] text-primary">Synchronizing Memory Mainframe</span>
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
                      "h-12 w-12 rounded-[20px] shrink-0 transition-transform group-hover:scale-110 duration-300 border border-white/10 shadow-2xl",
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
                      "flex flex-col gap-3 max-w-[85%]",
                      msg.role === "user" ? "items-end" : "items-start"
                    )}>
                      <div className={cn(
                        "px-8 py-5 rounded-[32px] text-[16px] font-medium leading-relaxed glass-morphism whitespace-pre-wrap transition-all duration-300",
                        msg.role === "user" 
                          ? "bg-primary text-white shadow-[0_0_40px_rgba(14,165,233,0.3)] rounded-tr-none border-primary/30" 
                          : "bg-white/[0.04] text-white/90 rounded-tl-none border-white/10"
                      )}>
                        {msg.content}
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground/30 px-3">
                        {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Transmitting...'}
                      </span>
                    </div>
                  </div>
                ))}

                {isTyping && (
                  <div className="flex gap-6 animate-in fade-in duration-300">
                    <Avatar className={cn("h-12 w-12 rounded-[20px] border border-white/10 shadow-2xl", personalityConfig[personality].avatarBg)}>
                      <div className="flex items-center justify-center w-full h-full text-white">
                        {React.createElement(personalityConfig[personality].icon, { className: "h-6 w-6" })}
                      </div>
                    </Avatar>
                    <div className="glass-morphism px-8 py-5 rounded-[32px] rounded-tl-none border-white/10 flex flex-col gap-4 min-w-[140px] bg-white/[0.02]">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <span className="h-2 w-2 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <span className="h-2 w-2 bg-primary rounded-full animate-bounce" />
                      </div>
                      <span className="text-[9px] font-black text-primary uppercase tracking-[0.4em]">Synthesizing Neural Path</span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-48 text-center space-y-14 opacity-30">
                <div className="p-12 glass-morphism rounded-full animate-float relative bg-white/[0.01]">
                  <BrainCircuit className="h-24 w-24 text-primary" />
                  <div className="absolute -inset-6 bg-primary/20 rounded-full blur-[60px] animate-pulse" />
                </div>
                <div className="space-y-5 max-w-lg">
                  <h3 className="text-4xl font-black font-headline text-white tracking-tighter">Strategic Interface Online</h3>
                  <p className="text-lg font-medium text-muted-foreground/60 leading-relaxed px-10">
                    Neural link stabilized. Select an operational mode and transmit your academic data strings to receive optimized intelligence.
                  </p>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Floating AI Input Terminal */}
        <div className="absolute bottom-0 left-0 right-0 p-10 pt-0 pointer-events-none">
          <div className="max-w-4xl mx-auto pointer-events-auto">
            <form 
              onSubmit={handleSend} 
              className="relative glass-morphism rounded-[32px] border-white/10 bg-black/70 backdrop-blur-3xl p-4 flex items-center gap-4 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)] group/form hover:border-white/20 transition-all duration-500"
            >
              <div className="flex items-center justify-center h-14 w-14 rounded-[22px] bg-white/5 text-muted-foreground group-hover/form:text-primary transition-colors">
                <Terminal className="h-6 w-6" />
              </div>
              
              <Input 
                placeholder={`Transmit query to ${personalityConfig[personality].label.toLowerCase()}...`} 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isTyping}
                className="flex-1 h-14 bg-transparent border-none text-white text-lg placeholder:text-white/20 focus-visible:ring-0 focus-visible:ring-offset-0 px-3"
              />

              <Button 
                type="submit" 
                disabled={!input.trim() || isTyping}
                className={cn(
                  "h-14 w-14 rounded-[22px] transition-all duration-300 shadow-2xl active:scale-90 group/btn shrink-0",
                  personality === 'coach' ? "bg-red-500 hover:bg-red-600 shadow-red-500/30" : 
                  personality === 'mentor' ? "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/30" : 
                  "bg-primary hover:bg-primary/90 shadow-primary/30"
                )}
              >
                {isTyping ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <Send className="h-6 w-6 group-hover/btn:translate-x-1 group-hover/btn:-translate-y-1 transition-transform" />
                )}
              </Button>
            </form>
            
            <p className="mt-6 text-[10px] font-black uppercase tracking-[0.6em] text-center text-white/5">
              Secure Intelligence Feed • End-to-End Encrypted
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}