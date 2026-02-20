
"use client";

import React, { useState, useRef, useEffect } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase, addDocumentNonBlocking } from "@/firebase";
import { collection, query, orderBy, serverTimestamp } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar } from "@/components/ui/avatar";
import { 
  Send, 
  User as UserIcon, 
  Loader2, 
  HeartHandshake,
  ShieldAlert,
  Workflow,
  BrainCircuit,
  Terminal,
  Activity,
  AlertCircle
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
    
    // Log user message to Firestore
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

      // Execute Intelligence Request via Secure Server Action
      const response = await chatWithAssistant({
        message: userMessage,
        subjects: subjectContext,
        personality: personality,
        history: recentHistory,
      });

      // Log AI response to Firestore
      addDocumentNonBlocking(chatRef, {
        userId: user.uid,
        role: "assistant",
        content: response.text,
        timestamp: serverTimestamp(),
      });
    } catch (error: any) {
      console.error("Assistant Error:", error);
      toast({ 
        variant: "destructive", 
        title: "Neural Link Fault", 
        description: error.message || "Uplink interrupted. Please recalibrate and retry." 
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
      avatarBg: "bg-gradient-to-br from-red-600 to-red-900 shadow-[0_0_30px_rgba(239,68,68,0.5)]" 
    },
    mentor: { 
      icon: HeartHandshake, 
      label: "Friendly Mentor", 
      color: "text-emerald-400", 
      avatarBg: "bg-gradient-to-br from-emerald-500 to-teal-800 shadow-[0_0_30px_rgba(16,185,129,0.5)]" 
    },
    planner: { 
      icon: Workflow, 
      label: "Strategic Planner", 
      color: "text-blue-400", 
      avatarBg: "bg-gradient-to-br from-blue-600 to-indigo-900 shadow-[0_0_30px_rgba(37,99,235,0.5)]" 
    },
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] max-w-6xl mx-auto relative px-8 pt-12">
      {/* AI Immersive Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-12 mb-16">
        <div className="space-y-6">
          <div className="flex items-center gap-6">
            <Badge variant="outline" className="px-6 py-2 text-[10px] uppercase tracking-[0.6em] font-black border-primary/20 bg-primary/5 text-primary rounded-full">
              Intelligence Protocol 3.0
            </Badge>
            <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.4em] text-emerald-500">
              <Activity className="h-4 w-4 animate-pulse" />
              Live Link
            </div>
          </div>
          <h1 className="text-6xl md:text-8xl font-headline tracking-tighter text-white">AI Oracle</h1>
          <p className="text-muted-foreground/40 text-2xl font-medium max-w-2xl leading-relaxed">High-fidelity context-aware neural guidance for operational excellence.</p>
        </div>

        <Tabs 
          value={personality} 
          onValueChange={(val) => setPersonality(val as PersonalityMode)}
          className="glass-morphism p-3 rounded-full bg-black/40"
        >
          <TabsList className="grid grid-cols-3 bg-transparent h-16 w-[480px] gap-2">
            <TabsTrigger value="coach" className="rounded-full text-[11px] font-black uppercase tracking-widest gap-3 data-[state=active]:bg-red-500 data-[state=active]:text-white transition-all duration-500">
              <ShieldAlert className="h-5 w-5" />
              Coach
            </TabsTrigger>
            <TabsTrigger value="mentor" className="rounded-full text-[11px] font-black uppercase tracking-widest gap-3 data-[state=active]:bg-emerald-500 data-[state=active]:text-white transition-all duration-500">
              <HeartHandshake className="h-5 w-5" />
              Mentor
            </TabsTrigger>
            <TabsTrigger value="planner" className="rounded-full text-[11px] font-black uppercase tracking-widest gap-3 data-[state=active]:bg-blue-500 data-[state=active]:text-white transition-all duration-500">
              <Workflow className="h-5 w-5" />
              Planner
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Main Chat Mainframe */}
      <div className="flex-1 flex flex-col glass-morphism rounded-[64px] overflow-hidden relative border-white/5 bg-black/40 shadow-3xl mb-8">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent pointer-events-none" />
        
        <ScrollArea ref={scrollRef} className="flex-1">
          <div className="flex flex-col gap-16 p-12 md:p-24 pb-48 max-w-5xl mx-auto">
            {messagesLoading ? (
              <div className="flex flex-col items-center justify-center py-64 gap-12 opacity-30">
                <Loader2 className="h-20 w-20 text-primary animate-spin" />
                <span className="text-[12px] font-black uppercase tracking-[0.8em] text-primary">Syncing Memory Core</span>
              </div>
            ) : messages && messages.length > 0 ? (
              <>
                {messages.map((msg) => (
                  <div 
                    key={msg.id} 
                    className={cn(
                      "flex gap-8 group animate-in fade-in slide-in-from-bottom-6 duration-1000",
                      msg.role === "user" ? "flex-row-reverse" : "flex-row"
                    )}
                  >
                    <Avatar className={cn(
                      "h-14 w-14 rounded-[28px] shrink-0 transition-transform group-hover:scale-110 duration-500 border border-white/5 shadow-2xl",
                      msg.role === "assistant" ? personalityConfig[personality].avatarBg : "bg-white/10"
                    )}>
                      {msg.role === "assistant" ? (
                        <div className="flex items-center justify-center w-full h-full text-white">
                          {React.createElement(personalityConfig[personality].icon, { className: "h-7 w-7" })}
                        </div>
                      ) : (
                        <div className="flex items-center justify-center w-full h-full text-white/50">
                          <UserIcon className="h-7 w-7" />
                        </div>
                      )}
                    </Avatar>
                    
                    <div className={cn(
                      "flex flex-col gap-4 max-w-[80%]",
                      msg.role === "user" ? "items-end" : "items-start"
                    )}>
                      <div className={cn(
                        "px-10 py-7 rounded-[40px] text-[18px] font-medium leading-relaxed glass-morphism whitespace-pre-wrap transition-all duration-500",
                        msg.role === "user" 
                          ? "bg-primary text-white shadow-3xl rounded-tr-none border-primary/20" 
                          : "bg-white/[0.02] text-white/90 rounded-tl-none border-white/5"
                      )}>
                        {msg.content}
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/10 px-6">
                        {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Transmitting...'}
                      </span>
                    </div>
                  </div>
                ))}

                {isTyping && (
                  <div className="flex gap-8 animate-in fade-in duration-500">
                    <Avatar className={cn("h-14 w-14 rounded-[28px] border border-white/5 shadow-2xl", personalityConfig[personality].avatarBg)}>
                      <div className="flex items-center justify-center w-full h-full text-white">
                        {React.createElement(personalityConfig[personality].icon, { className: "h-7 w-7" })}
                      </div>
                    </Avatar>
                    <div className="glass-morphism px-10 py-7 rounded-[40px] rounded-tl-none border-white/5 flex flex-col gap-5 min-w-[180px] bg-white/[0.01]">
                      <div className="flex items-center gap-3">
                        <span className="h-2.5 w-2.5 bg-primary rounded-full animate-bounce [animation-delay:-0.3s] shadow-[0_0_10px_rgba(14,165,233,0.8)]" />
                        <span className="h-2.5 w-2.5 bg-primary rounded-full animate-bounce [animation-delay:-0.15s] shadow-[0_0_10px_rgba(14,165,233,0.8)]" />
                        <span className="h-2.5 w-2.5 bg-primary rounded-full animate-bounce shadow-[0_0_10px_rgba(14,165,233,0.8)]" />
                      </div>
                      <span className="text-[10px] font-black text-primary uppercase tracking-[0.6em]">Synthesizing Logic</span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-64 text-center space-y-20 opacity-20">
                <div className="p-16 glass-morphism rounded-full animate-float relative bg-white/[0.01]">
                  <BrainCircuit className="h-32 w-32 text-primary" />
                  <div className="absolute -inset-12 bg-primary/10 rounded-full blur-[100px] animate-pulse" />
                </div>
                <div className="space-y-6 max-w-xl">
                  <h3 className="text-5xl font-black font-headline text-white tracking-tighter">Command Interface Online</h3>
                  <p className="text-xl font-medium text-muted-foreground/40 leading-relaxed px-12">
                    Neural link stabilized. Select an operational mode and transmit your query to begin data synthesis.
                  </p>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Minimal Floating AI Terminal */}
        <div className="absolute bottom-0 left-0 right-0 p-12 pt-0 pointer-events-none">
          <div className="max-w-4xl mx-auto pointer-events-auto">
            <form 
              onSubmit={handleSend} 
              className="relative glass-morphism rounded-full border-white/10 bg-black/80 backdrop-blur-3xl p-4 flex items-center gap-6 shadow-3xl group/form hover:border-white/20 transition-all duration-700"
            >
              <div className="flex items-center justify-center h-16 w-16 rounded-full bg-white/5 text-muted-foreground group-hover/form:text-primary transition-colors">
                <Terminal className="h-7 w-7" />
              </div>
              
              <Input 
                placeholder={`Transmit query to ${personalityConfig[personality].label.toLowerCase()}...`} 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isTyping}
                className="flex-1 h-16 bg-transparent border-none text-white text-xl placeholder:text-white/20 focus-visible:ring-0 focus-visible:ring-offset-0 px-4 font-medium"
              />

              <Button 
                type="submit" 
                disabled={!input.trim() || isTyping}
                className={cn(
                  "h-16 w-16 rounded-full transition-all duration-500 shadow-3xl active:scale-90 group/btn shrink-0",
                  personality === 'coach' ? "bg-red-500 hover:bg-red-600" : 
                  personality === 'mentor' ? "bg-emerald-500 hover:bg-emerald-600" : 
                  "bg-primary hover:bg-primary/90"
                )}
              >
                {isTyping ? (
                  <Loader2 className="h-7 w-7 animate-spin" />
                ) : (
                  <Send className="h-7 w-7 group-hover/btn:translate-x-2 group-hover/btn:-translate-y-2 transition-transform duration-500" />
                )}
              </Button>
            </form>
            
            <p className="mt-8 text-[9px] font-black uppercase tracking-[1em] text-center text-white/5">
              Secure Intelligence Feed • Neural-End Cryptography
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
