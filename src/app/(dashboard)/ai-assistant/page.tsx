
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
  MessageSquare,
  Search,
  Sparkles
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

      if (response && response.text) {
        addDocumentNonBlocking(chatRef, {
          userId: user.uid,
          role: "assistant",
          content: response.text,
          timestamp: serverTimestamp(),
        });
      } else {
        throw new Error("Assistant did not return a valid response.");
      }
    } catch (error: any) {
      toast({ 
        variant: "destructive", 
        title: "Assistant Unavailable", 
        description: error.message || "Failed to reach the assistant. Please try again." 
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
      avatarBg: "bg-red-500/10 border-red-500/20" 
    },
    mentor: { 
      icon: HeartHandshake, 
      label: "Friendly Mentor", 
      color: "text-emerald-400", 
      avatarBg: "bg-emerald-500/10 border-emerald-500/20" 
    },
    planner: { 
      icon: Workflow, 
      label: "Strategic Planner", 
      color: "text-blue-400", 
      avatarBg: "bg-blue-500/10 border-blue-500/20" 
    },
  };

  return (
    <div className="flex flex-col h-full max-w-5xl mx-auto px-6 py-10 gap-8">
      {/* Refined Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shrink-0">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="px-3 py-1 text-[10px] uppercase tracking-widest font-bold border-primary/20 bg-primary/5 text-primary rounded-full">
              Assistant
            </Badge>
            <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-emerald-500/70">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Ready
            </div>
          </div>
          <h1 className="text-4xl font-black font-headline tracking-tight text-white">How can I help you today?</h1>
          <p className="text-muted-foreground/50 text-base font-medium max-w-xl">
            Get personalized study plans, academic advice, and answers to your questions.
          </p>
        </div>

        <Tabs 
          value={personality} 
          onValueChange={(val) => setPersonality(val as PersonalityMode)}
          className="bg-white/5 p-1 rounded-xl"
        >
          <TabsList className="bg-transparent h-10 w-[320px] gap-1">
            <TabsTrigger value="coach" className="rounded-lg text-[10px] font-bold uppercase tracking-wider gap-2 data-[state=active]:bg-white data-[state=active]:text-black">
              Coach
            </TabsTrigger>
            <TabsTrigger value="mentor" className="rounded-lg text-[10px] font-bold uppercase tracking-wider gap-2 data-[state=active]:bg-white data-[state=active]:text-black">
              Mentor
            </TabsTrigger>
            <TabsTrigger value="planner" className="rounded-lg text-[10px] font-bold uppercase tracking-wider gap-2 data-[state=active]:bg-white data-[state=active]:text-black">
              Planner
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Main Chat Mainframe */}
      <div className="flex-1 flex flex-col glass-morphism rounded-[32px] overflow-hidden border-white/5 bg-white/[0.01] shadow-xl min-h-0">
        <ScrollArea ref={scrollRef} className="flex-1">
          <div className="flex flex-col gap-10 p-8 md:p-12 max-w-3xl mx-auto">
            {messagesLoading ? (
              <div className="flex flex-col items-center justify-center py-20 gap-4 opacity-20">
                <Loader2 className="h-10 w-10 text-primary animate-spin" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-primary">Loading History</span>
              </div>
            ) : messages && messages.length > 0 ? (
              <>
                {messages.map((msg) => (
                  <div 
                    key={msg.id} 
                    className={cn(
                      "flex gap-5",
                      msg.role === "user" ? "flex-row-reverse" : "flex-row"
                    )}
                  >
                    <Avatar className={cn(
                      "h-10 w-10 rounded-xl shrink-0 border border-white/5 shadow-lg flex items-center justify-center",
                      msg.role === "assistant" ? "bg-primary text-white" : "bg-white/5 text-white/40"
                    )}>
                      {msg.role === "assistant" ? (
                        React.createElement(personalityConfig[personality].icon, { className: "h-5 w-5" })
                      ) : (
                        <UserIcon className="h-5 w-5" />
                      )}
                    </Avatar>
                    
                    <div className={cn(
                      "flex flex-col gap-2 max-w-[80%]",
                      msg.role === "user" ? "items-end" : "items-start"
                    )}>
                      <div className={cn(
                        "px-6 py-4 rounded-2xl text-[15px] font-medium leading-relaxed whitespace-pre-wrap transition-all",
                        msg.role === "user" 
                          ? "bg-primary text-white rounded-tr-none" 
                          : "bg-white/5 text-white/90 rounded-tl-none border border-white/5"
                      )}>
                        {msg.content}
                      </div>
                      <span className="text-[9px] font-bold uppercase tracking-widest text-white/10 px-2">
                        {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...'}
                      </span>
                    </div>
                  </div>
                ))}

                {isTyping && (
                  <div className="flex gap-5 animate-in fade-in duration-300">
                    <Avatar className="h-10 w-10 rounded-xl bg-primary text-white border border-white/5 shadow-lg flex items-center justify-center">
                      {React.createElement(personalityConfig[personality].icon, { className: "h-5 w-5" })}
                    </Avatar>
                    <div className="bg-white/5 px-6 py-4 rounded-2xl rounded-tl-none border border-white/5 flex flex-col gap-2 min-w-[120px]">
                      <div className="flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce" />
                      </div>
                      <span className="text-[9px] font-bold text-primary/70 uppercase tracking-widest">Assistant is thinking</span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center space-y-8 opacity-20">
                <div className="p-10 bg-white/5 rounded-full">
                  <MessageSquare className="h-16 w-16 text-primary" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-black text-white">Assistant Ready</h3>
                  <p className="text-base font-medium text-muted-foreground max-w-xs mx-auto">
                    Select a personality mode and start a conversation to get personalized study guidance.
                  </p>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Minimal Input Terminal */}
        <div className="p-8 border-t border-white/5 bg-black/20 shrink-0">
          <form 
            onSubmit={handleSend} 
            className="relative bg-white/5 hover:bg-white/[0.07] transition-all rounded-2xl border border-white/10 p-1.5 flex items-center gap-3 max-w-3xl mx-auto shadow-2xl group"
          >
            <div className="flex items-center justify-center h-10 w-10 rounded-xl text-white/20 group-focus-within:text-primary transition-colors ml-2">
              <Sparkles className="h-5 w-5" />
            </div>
            
            <Input 
              placeholder={`Ask the ${personality} anything...`} 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isTyping}
              className="flex-1 h-12 bg-transparent border-none text-white text-base placeholder:text-white/20 focus-visible:ring-0 focus-visible:ring-offset-0 px-2 font-medium"
            />

            <Button 
              type="submit" 
              disabled={!input.trim() || isTyping}
              className="h-11 px-6 rounded-xl font-bold transition-all shadow-lg active:scale-95"
            >
              {isTyping ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <span className="hidden sm:inline mr-2">Send</span>
                  <Send className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>
          <p className="mt-4 text-[9px] font-bold uppercase tracking-[0.2em] text-center text-white/5">
            Your conversations are private and secure.
          </p>
        </div>
      </div>
    </div>
  );
}
