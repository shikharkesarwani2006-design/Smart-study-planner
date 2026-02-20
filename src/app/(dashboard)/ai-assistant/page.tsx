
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
  Eraser
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export default function AiAssistantPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const messagesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, "users", user.uid, "chat"),
      orderBy("timestamp", "asc")
    );
  }, [firestore, user]);

  const { data: messages, isLoading } = useCollection(messagesQuery);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !user || !firestore) return;

    const userMessage = input.trim();
    setInput("");

    const chatRef = collection(firestore, "users", user.uid, "chat");
    
    // Save user message
    addDocumentNonBlocking(chatRef, {
      userId: user.uid,
      role: "user",
      content: userMessage,
      timestamp: serverTimestamp(),
    });

    // Mock response logic (In a real app, this would trigger a server action/Genkit flow)
    setTimeout(() => {
      addDocumentNonBlocking(chatRef, {
        userId: user.uid,
        role: "assistant",
        content: `I've received your query: "${userMessage}". I am your dedicated ExamSmart Study Assistant. How else can I help you optimize your preparation today?`,
        timestamp: serverTimestamp(),
      });
    }, 1000);
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto h-[calc(100vh-140px)] flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-black border-primary/20 bg-primary/5 text-primary">
            Cognitive Layer
          </Badge>
          <div className="flex items-center gap-1 text-xs font-bold text-muted-foreground">
            <Sparkles className="h-3 w-3 text-primary" />
            Real-time Synthesis
          </div>
        </div>
        <h1 className="text-4xl font-black font-headline tracking-tighter text-slate-900 dark:text-slate-50">Study Assistant</h1>
        <p className="text-muted-foreground text-lg font-medium">
          Context-aware AI support for subject mastery and workload management.
        </p>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden border-none shadow-2xl bg-white dark:bg-slate-900">
        <CardHeader className="border-b border-border/50 bg-slate-50/50 dark:bg-slate-800/50 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary rounded-xl shadow-lg shadow-primary/20">
                <Bot className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <CardTitle className="text-base font-black font-headline">AI Tutor</CardTitle>
                <div className="flex items-center gap-1.5">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Operational</span>
                </div>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 p-0 overflow-hidden relative">
          <ScrollArea ref={scrollRef} className="h-full p-6">
            <div className="flex flex-col gap-6 max-w-3xl mx-auto pb-6">
              {isLoading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="h-8 w-8 text-primary animate-spin" />
                </div>
              ) : messages && messages.length > 0 ? (
                messages.map((msg) => (
                  <div 
                    key={msg.id} 
                    className={cn(
                      "flex gap-4 group animate-in fade-in slide-in-from-bottom-2 duration-300",
                      msg.role === "user" ? "flex-row-reverse" : "flex-row"
                    )}
                  >
                    <Avatar className={cn(
                      "h-9 w-9 rounded-xl shadow-md shrink-0",
                      msg.role === "assistant" ? "bg-primary text-primary-foreground" : "bg-muted"
                    )}>
                      {msg.role === "assistant" ? (
                        <div className="flex items-center justify-center w-full h-full">
                          <Bot className="h-5 w-5" />
                        </div>
                      ) : (
                        <div className="flex items-center justify-center w-full h-full text-muted-foreground">
                          <UserIcon className="h-5 w-5" />
                        </div>
                      )}
                    </Avatar>
                    
                    <div className={cn(
                      "flex flex-col gap-1.5 max-w-[80%]",
                      msg.role === "user" ? "items-end" : "items-start"
                    )}>
                      <div className={cn(
                        "p-4 rounded-2xl text-sm font-medium leading-relaxed shadow-sm",
                        msg.role === "user" 
                          ? "bg-primary text-primary-foreground rounded-tr-none" 
                          : "bg-muted/50 dark:bg-slate-800 rounded-tl-none border border-border/20"
                      )}>
                        {msg.content}
                      </div>
                      <span className="text-[9px] font-black uppercase tracking-tighter text-muted-foreground opacity-50 px-1">
                        {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Pending'}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 opacity-40">
                  <div className="p-6 bg-slate-50 dark:bg-slate-800 rounded-full">
                    <MessageSquare className="h-10 w-10 text-muted-foreground" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold font-headline">Intelligence Channel Open</h3>
                    <p className="text-sm font-medium max-w-xs mx-auto">
                      Ask about your study schedule, exam strategies, or subject-specific concepts.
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
              placeholder="Query the study assistant..." 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="h-12 rounded-xl bg-white dark:bg-slate-900 border-none shadow-inner font-medium focus-visible:ring-primary"
            />
            <Button 
              type="submit" 
              disabled={!input.trim()}
              className="h-12 w-12 rounded-xl shadow-xl shadow-primary/20 transition-all hover:scale-105"
            >
              <Send className="h-5 w-5" />
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}
