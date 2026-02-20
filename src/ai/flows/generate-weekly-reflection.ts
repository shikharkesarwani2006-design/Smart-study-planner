'use server';
/**
 * @fileOverview This file defines a Genkit flow for generating a weekly reflection for a student.
 * It summarizes overall progress, highlights weakest and highest stress subjects, and suggests a personalized action plan.
 *
 * - generateWeeklyReflection - A function that generates the weekly reflection.
 * - WeeklyReflectionInput - The input type for the generateWeeklyReflection function.
 * - WeeklyReflectionOutput - The return type for the generateWeeklyReflection function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const WeeklyReflectionInputSchema = z.object({
  overallProgressPercentage: z
    .number()
    .min(0)
    .max(100)
    .describe('The overall progress percentage across all subjects.'),
  weakestSubject: z
    .object({
      name: z.string().describe('The name of the weakest subject.'),
      completedTopics: z.number().describe('Number of topics completed in the weakest subject.'),
      totalTopics: z.number().describe('Total number of topics in the weakest subject.'),
      difficulty: z.number().min(1).max(5).describe('Difficulty level (1-5) of the weakest subject.'),
      backlogTopics: z.number().describe('Number of backlog topics in the weakest subject.'),
    })
    .describe('Details about the subject with the lowest progress.'),
  highestStressSubject: z
    .object({
      name: z.string().describe('The name of the highest stress subject.'),
      stressLevel: z.number().describe('Calculated stress level for the highest stress subject.'),
      difficulty: z.number().min(1).max(5).describe('Difficulty level (1-5) of the highest stress subject.'),
      remainingTopics: z.number().describe('Number of remaining topics for the highest stress subject.'),
    })
    .describe('Details about the subject causing the most stress.'),
  closestExam: z
    .object({
      subjectName: z.string().describe('The name of the subject with the closest exam.'),
      daysLeft: z.number().describe('Number of days left until the closest exam.'),
    })
    .describe('Details about the exam that is closest in time.'),
});
export type WeeklyReflectionInput = z.infer<typeof WeeklyReflectionInputSchema>;

const WeeklyReflectionOutputSchema = z.object({
  performanceSummary: z.string().describe('A concise summary of the current academic performance.'),
  improvementSuggestions: z.array(z.string()).min(3).max(3).describe('Exactly 3 actionable improvement suggestions based on the data.'),
  motivationLine: z.string().describe('A single powerful and personalized motivation line.'),
});
export type WeeklyReflectionOutput = z.infer<typeof WeeklyReflectionOutputSchema>;

const weeklyReflectionPrompt = ai.definePrompt({
  name: 'weeklyReflectionPrompt',
  input: {schema: WeeklyReflectionInputSchema},
  output: {schema: WeeklyReflectionOutputSchema},
  prompt: `You are an AI study assistant providing a weekly reflection for a student.

Here is the student's current progress data:
Overall Progress: {{overallProgressPercentage}}%

Weakest Subject:
  Name: {{{weakestSubject.name}}}
  Completed Topics: {{weakestSubject.completedTopics}} / {{weakestSubject.totalTopics}}
  Difficulty: {{weakestSubject.difficulty}}
  Backlog Topics: {{weakestSubject.backlogTopics}}

Highest Stress Subject:
  Name: {{{highestStressSubject.name}}}
  Stress Level: {{highestStressSubject.stressLevel}}
  Difficulty: {{highestStressSubject.difficulty}}
  Remaining Topics: {{highestStressSubject.remainingTopics}}

Closest Exam:
  Subject: {{{closestExam.subjectName}}}
  Days Left: {{closestExam.daysLeft}}

Based on this information, generate:
1. A concise performance summary that highlights their momentum and identifies their biggest challenge.
2. Exactly 3 actionable and specific improvement suggestions. One should address the weakest subject, one for the highest stress subject, and one for the closest exam.
3. A single, powerful motivation line to keep them focused.

Ensure the tone is encouraging and professional.`,
});

const generateWeeklyReflectionFlow = ai.defineFlow(
  {
    name: 'generateWeeklyReflectionFlow',
    inputSchema: WeeklyReflectionInputSchema,
    outputSchema: WeeklyReflectionOutputSchema,
  },
  async input => {
    const {output} = await weeklyReflectionPrompt(input);
    if (!output) {
      throw new Error('Failed to generate weekly reflection.');
    }
    return output;
  }
);

export async function generateWeeklyReflection(
  input: WeeklyReflectionInput
): Promise<WeeklyReflectionOutput> {
  return generateWeeklyReflectionFlow(input);
}
