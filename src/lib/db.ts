import { db } from "./firebase";
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  getDocs, 
  query, 
  where,
  Timestamp,
  addDoc
} from "firebase/firestore";

export interface UserStats {
  streak: number;
  xp: number;
  level: number;
  last_active: Timestamp;
}

export interface Subject {
  id?: string;
  name: string;
  total_topics: number;
  completed_topics: number;
  difficulty: number;
  exam_date: string; // ISO string for easier date handling in inputs
  backlog_topics: number;
  last_update: Timestamp;
}

export async function initUserStats(uid: string) {
  const statsRef = doc(db, "users", uid, "stats", "main");
  const docSnap = await getDoc(statsRef);
  
  if (!docSnap.exists()) {
    await setDoc(statsRef, {
      streak: 0,
      xp: 0,
      level: 1,
      last_active: Timestamp.now()
    });
  }
}

export async function getUserStats(uid: string): Promise<UserStats | null> {
  const statsRef = doc(db, "users", uid, "stats", "main");
  const docSnap = await getDoc(statsRef);
  return docSnap.exists() ? docSnap.data() as UserStats : null;
}

export async function addSubject(uid: string, subject: Omit<Subject, "last_update">) {
  const subjectsRef = collection(db, "users", uid, "subjects");
  await addDoc(subjectsRef, {
    ...subject,
    last_update: Timestamp.now()
  });
}

export async function getSubjects(uid: string): Promise<Subject[]> {
  const subjectsRef = collection(db, "users", uid, "subjects");
  const querySnapshot = await getDocs(subjectsRef);
  return querySnapshot.docs.map(doc => ({ 
    id: doc.id, 
    ...doc.data() 
  } as Subject));
}

export async function updateSubjectProgress(uid: string, subjectId: string, completedTopics: number) {
  const subjectRef = doc(db, "users", uid, "subjects", subjectId);
  const subjectSnap = await getDoc(subjectRef);
  if (!subjectSnap.exists()) return;
  
  const oldData = subjectSnap.data() as Subject;
  const newCompleted = Math.min(completedTopics, oldData.total_topics);
  const diff = newCompleted - oldData.completed_topics;
  
  await updateDoc(subjectRef, {
    completed_topics: newCompleted,
    last_update: Timestamp.now()
  });

  if (diff > 0) {
    const statsRef = doc(db, "users", uid, "stats", "main");
    const statsSnap = await getDoc(statsRef);
    if (statsSnap.exists()) {
      const currentStats = statsSnap.data() as UserStats;
      const gainedXP = diff * 10;
      let newXP = currentStats.xp + gainedXP;
      let newLevel = currentStats.level;
      
      while (newXP >= 100) {
        newXP -= 100;
        newLevel += 100; // Actually, let's say Level = Math.floor(totalXP / 100) + 1
      }
      // Simple Leveling: Every 100 XP is a level
      const totalXP = (currentStats.level - 1) * 100 + currentStats.xp + gainedXP;
      const calculatedLevel = Math.floor(totalXP / 100) + 1;
      const calculatedXP = totalXP % 100;

      await updateDoc(statsRef, {
        xp: calculatedXP,
        level: calculatedLevel,
        last_active: Timestamp.now()
      });
    }
  }
}

export function calculateDaysLeft(examDate: string) {
  const today = new Date();
  const exam = new Date(examDate);
  const diffTime = exam.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

export function calculateUrgency(subject: Subject) {
  const daysLeft = calculateDaysLeft(subject.exam_date);
  const remainingTopics = subject.total_topics - subject.completed_topics + subject.backlog_topics;
  return subject.difficulty / Math.max(daysLeft, 1);
}

export function calculateStress(subject: Subject) {
  const daysLeft = calculateDaysLeft(subject.exam_date);
  const remainingTopics = subject.total_topics - subject.completed_topics + subject.backlog_topics;
  return (subject.difficulty * remainingTopics) / Math.max(daysLeft, 1);
}