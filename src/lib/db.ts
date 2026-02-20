/**
 * @fileOverview Utility functions for subject-related calculations.
 * These are "pure" functions used across the dashboard to calculate metrics 
 * like days remaining, urgency, and stress levels.
 */

export function calculateDaysLeft(examDate: string) {
  if (!examDate) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exam = new Date(examDate);
  exam.setHours(0, 0, 0, 0);
  const diffTime = exam.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

export function calculateUrgency(subject: any) {
  const daysLeft = calculateDaysLeft(subject.exam_date);
  return subject.difficulty / Math.max(daysLeft, 1);
}

export function calculateStress(subject: any) {
  const daysLeft = calculateDaysLeft(subject.exam_date);
  const remainingTopics = (subject.total_topics || 0) - (subject.completed_topics || 0) + (subject.backlog_topics || 0);
  // Stress formula: (difficulty * remaining topics) / days remaining
  return (subject.difficulty * remainingTopics) / Math.max(daysLeft, 1);
}
