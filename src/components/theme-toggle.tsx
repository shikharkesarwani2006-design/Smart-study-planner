"use client";

import { useEffect } from "react";
import { useUser, useFirestore, useDoc, useMemoFirebase, setDocumentNonBlocking } from "@/firebase";
import { doc } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Sun, Moon } from "lucide-react";

export function ThemeToggle() {
  const { user } = useUser();
  const firestore = useFirestore();

  const settingsRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, "users", user.uid, "settings", "main");
  }, [firestore, user]);

  const { data: settings } = useDoc(settingsRef);

  useEffect(() => {
    // Default to 'light' if no settings exist yet
    const theme = settings?.theme || "light";
    const root = window.document.documentElement;
    
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [settings]);

  const toggleTheme = () => {
    if (!settingsRef || !user) return;
    
    const currentTheme = settings?.theme || "light";
    const nextTheme = currentTheme === "light" ? "dark" : "light";
    
    setDocumentNonBlocking(settingsRef, {
      theme: nextTheme,
      userId: user.uid
    }, { merge: true });
  };

  return (
    <Button 
      variant="ghost" 
      size="icon" 
      onClick={toggleTheme}
      className="rounded-full hover:bg-accent transition-all duration-300 h-10 w-10"
      title={settings?.theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
    >
      {settings?.theme === "dark" ? (
        <Sun className="h-5 w-5 text-yellow-400 animate-in zoom-in-50 duration-300" />
      ) : (
        <Moon className="h-5 w-5 text-slate-700 animate-in zoom-in-50 duration-300" />
      )}
    </Button>
  );
}