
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
  MessageSquare,
  Sparkles,
  Target,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { chatWithAssistant } from "@/ai/flows/chat-with-assistant";
import { calculateStress, calculateDaysLeft } from "@/lib/db";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type PersonalityMode = 'coach' | 'mentor' | 'planner';

const personalityStyles: Record<PersonalityMode, {
  border: string;
  glow: string;
  button: string;
  placeholder: string;
  icon: string;
  accent: string;
}> = {
  coach: {
    border: "group-focus-within:border-red-500/50",
    glow: "from-red-500/20 to-orange-500/20",
    button: "bg-red-500 hover:bg-red-600 shadow-red-500/20",
    placeholder: "Message your coach...",
    icon: "group-focus-within:text-red-500",
    accent: "text-red-500"
  },
  mentor: {
    border: "group-focus-within:border-blue-500/50",
    glow: "from-blue-500/20 to-cyan-500/20",
    button: "bg-blue-500 hover:bg-blue-600 shadow-blue-500/20",
    placeholder: "Message your mentor...",
    icon: "group-focus-within:text-blue-500",
    accent: "text-blue-500"
  },
  planner: {
    border: "group-focus-within:border-green-500/50",
    glow: "from-green-500/20 to-emerald-500/20",
    button: "bg-green-500 hover:bg-green-600 shadow-green-500/20",
    placeholder: "Message your planner...",
    icon: "group-focus-within:text-green-500",
    accent: "text-green-500"
  }
};

export default function AiAssistantPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [personality, setPersonality] = useState<PersonalityMode>('mentor');
  const scrollRef = useRef<HTMLDivElement>(null);

  const style = personalityStyles[personality];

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

      if (response) {
        const formattedAdvice = `**Priority Focus:** ${response.priorityFocus}\n\n**Weekly Strategy:** ${response.weeklyStrategy}\n\n**Stress Tip:** ${response.stressManagementTip}\n\n${response.conversationalResponse}`;

        addDocumentNonBlocking(chatRef, {
          userId: user.uid,
          role: "assistant",
          content: formattedAdvice,
          timestamp: serverTimestamp(),
        });
      }
    } catch (error: any) {
      toast({ 
        variant: "destructive", 
        title: "Assistant Error", 
        description: error.message || "Failed to get advice." 
      });
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-5xl mx-auto px-6 py-10 gap-8 page-transition">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shrink-0">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="px-3 py-1 text-[10px] uppercase tracking-widest font-bold border-primary/20 bg-primary/5 text-primary rounded-full">
              Study Assistant
            </Badge>
            <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-emerald-500/60">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
              Ready
            </div>
          </div>
          <h1 className="text-4xl font-black font-headline tracking-tight text-white">Assistant</h1>
        </div>

        <Tabs 
          value={personality} 
          onValueChange={(val) => setPersonality(val as PersonalityMode)}
          className="bg-white/5 p-1 rounded-2xl"
        >
          <TabsList className="bg-transparent h-11 w-[320px] gap-1">
            <TabsTrigger 
              value="coach" 
              className="flex-1 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all data-[state=active]:bg-red-500 data-[state=active]:text-white data-[state=active]:shadow-[0_0_20px_rgba(239,68,68,0.3)]"
            >
              Coach
            </TabsTrigger>
            <TabsTrigger 
              value="mentor" 
              className="flex-1 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all data-[state=active]:bg-blue-500 data-[state=active]:text-white data-[state=active]:shadow-[0_0_20px_rgba(59,130,246,0.3)]"
            >
              Mentor
            </TabsTrigger>
            <TabsTrigger 
              value="planner" 
              className="flex-1 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all data-[state=active]:bg-green-500 data-[state=active]:text-white data-[state=active]:shadow-[0_0_20px_rgba(34,197,94,0.3)]"
            >
              Planner
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex-1 flex flex-col glass-morphism rounded-[40px] overflow-hidden border-white/5 bg-white/[0.01] shadow-3xl relative">
        <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 via-transparent to-primary/5 opacity-10 pointer-events-none" />
        
        <ScrollArea ref={scrollRef} className="flex-1 relative z-10">
          <div className="flex flex-col gap-10 p-8 md:p-14 max-w-3xl mx-auto">
            {messagesLoading ? (
              <div className="flex flex-col items-center justify-center py-20 gap-4 opacity-30">
                <Loader2 className="h-8 w-8 text-primary animate-spin" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Fetching Messages</span>
              </div>
            ) : messages && messages.length > 0 ? (
              <>
                {messages.map((msg) => (
                  <div 
                    key={msg.id} 
                    className={cn(
                      "flex gap-5 animate-in fade-in slide-in-from-bottom-2 duration-500",
                      msg.role === "user" ? "flex-row-reverse" : "flex-row"
                    )}
                  >
                    <Avatar className={cn(
                      "h-10 w-10 rounded-2xl shrink-0 border border-white/5 shadow-2xl flex items-center justify-center",
                      msg.role === "assistant" ? "bg-primary text-white" : "bg-white/10 text-white/40"
                    )}>
                      {msg.role === "assistant" ? <Sparkles className="h-5 w-5" /> : <UserIcon className="h-5 w-5" />}
                    </Avatar>
                    
                    <div className={cn(
                      "flex flex-col gap-2 max-w-[85%]",
                      msg.role === "user" ? "items-end" : "items-start"
                    )}>
                      <div className={cn(
                        "px-6 py-4 rounded-[24px] text-[15px] font-medium leading-relaxed whitespace-pre-wrap transition-all shadow-xl",
                        msg.role === "user" 
                          ? "bg-primary text-white rounded-tr-none" 
                          : "bg-white/[0.04] text-white/90 rounded-tl-none border border-white/10 backdrop-blur-xl"
                      )}>
                        {msg.content}
                      </div>
                      <span className="text-[9px] font-black uppercase tracking-widest text-white/20 px-2">
                        {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                      </span>
                    </div>
                  </div>
                ))}

                {isTyping && (
                  <div className="flex gap-5 animate-in fade-in duration-500">
                    <Avatar className={cn(
                      "h-10 w-10 rounded-2xl border border-white/5 shadow-2xl flex items-center justify-center",
                      style.button,
                      "text-white"
                    )}>
                      <Sparkles className="h-5 w-5" />
                    </Avatar>
                    <div className="bg-white/[0.04] px-8 py-5 rounded-[24px] rounded-tl-none border border-white/10 flex flex-col gap-3 min-w-[140px] backdrop-blur-xl">
                      <div className="flex items-center gap-1.5">
                        <span className={cn("h-1.5 w-1.5 rounded-full animate-bounce [animation-delay:-0.3s]", style.button)} />
                        <span className={cn("h-1.5 w-1.5 rounded-full animate-bounce [animation-delay:-0.15s]", style.button)} />
                        <span className={cn("h-1.5 w-1.5 rounded-full animate-bounce", style.button)} />
                      </div>
                      <span className={cn("text-[9px] font-black uppercase tracking-widest opacity-70", style.accent)}>Analyzing Progress</span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-24 text-center space-y-8 opacity-20">
                <div className="p-10 bg-white/5 rounded-[48px] border border-white/5">
                  <MessageSquare className="h-16 w-16 text-primary" />
                </div>
                <div className="space-y-3">
                  <h3 className="text-3xl font-black text-white tracking-tighter">Assistant Ready</h3>
                  <p className="text-sm font-medium text-muted-foreground max-w-xs mx-auto">
                    Ask for a summary or strategic advice based on your current workload.
                  </p>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="p-10 border-t border-white/5 bg-black/20 shrink-0 relative z-10 backdrop-blur-2xl">
          <form 
            onSubmit={handleSend} 
            className="relative group max-w-3xl mx-auto"
          >
            <div className={cn(
              "absolute -inset-1.5 bg-gradient-to-r rounded-[30px] blur opacity-0 group-focus-within:opacity-100 transition duration-700",
              style.glow
            )} />
            
            <div className={cn(
              "relative bg-white/[0.04] transition-all rounded-[28px] border p-2 flex items-center gap-4",
              style.border,
              "border-white/10"
            )}>
              <div className={cn(
                "flex items-center justify-center h-12 w-12 rounded-2xl text-white/20 transition-colors ml-3",
                style.icon
              )}>
                <Target className="h-6 w-6" />
              </div>
              
              <Input 
                placeholder={style.placeholder} 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isTyping}
                className="flex-1 h-14 bg-transparent border-none text-white text-lg placeholder:text-white/20 focus-visible:ring-0 focus-visible:ring-offset-0 px-1 font-medium"
              />

              <Button 
                type="submit" 
                disabled={!input.trim() || isTyping}
                className={cn(
                  "h-14 px-8 rounded-2xl font-black transition-all shadow-2xl active:scale-95 group/send border-none",
                  style.button
                )}
              >
                {isTyping ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <span className="hidden sm:inline mr-3">Send</span>
                    <Send className="h-5 w-5 group-hover/send:translate-x-1 group-hover/send:-translate-y-1 transition-transform" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

