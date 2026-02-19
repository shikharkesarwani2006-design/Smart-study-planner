'use server';
/**
 * @fileOverview A Genkit flow that generates a personalized daily study plan based on subject urgency, difficulty, and remaining topics.
 *
 * - generateDailyStudyPlan - A function that handles the daily study plan generation process.
 * - DailyStudyPlanInput - The input type for the generateDailyStudyPlan function.
 * - DailyStudyPlanOutput - The return type for the generateDailyStudyPlan function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DailyStudyPlanSubjectInputSchema = z.object({
  name: z.string().describe('The name of the subject.'),
  difficulty: z.number().int().min(1).max(5).describe('The difficulty of the subject (1-5).'),
  remaining_topics: z.number().int().min(0).describe('The number of topics remaining to be studied for this subject.'),
  days_left: z.number().int().min(0).describe('The number of days left until the exam date for this subject.'),
});

const DailyStudyPlanInputSchema = z.object({
  subjects: z.array(DailyStudyPlanSubjectInputSchema).describe('An array of subjects with their details for planning.'),
});
export type DailyStudyPlanInput = z.infer<typeof DailyStudyPlanInputSchema>;

const DailyStudyPlanTaskOutputSchema = z.object({
  subject: z.string().describe('The name of the subject for this task.'),
  description: z.string().describe('A detailed description of the study task for this subject.'),
});

const DailyStudyPlanOutputSchema = z.object({
  daily_tasks: z.array(DailyStudyPlanTaskOutputSchema).describe('A list of study tasks allocated for the day.'),
});
export type DailyStudyPlanOutput = z.infer<typeof DailyStudyPlanOutputSchema>;

export async function generateDailyStudyPlan(
  input: DailyStudyPlanInput
): Promise<DailyStudyPlanOutput> {
  return generateDailyStudyPlanFlow(input);
}

const prompt = ai.definePrompt({
  name: 'dailyStudyPlanPrompt',
  input: {schema: DailyStudyPlanInputSchema},
  output: {schema: DailyStudyPlanOutputSchema},
  prompt: `You are an expert study planner. Your goal is to create an effective daily study plan for a student.

Here are the subjects the student needs to study:

{{#each subjects}}
- Subject: {{{name}}}
  Difficulty: {{{difficulty}}} (1-5, 5 being hardest)
  Remaining Topics: {{{remaining_topics}}}
  Days Left: {{{days_left}}}

{{/each}}

Calculate the urgency for each subject using the formula: urgency = difficulty / max(days_left, 1).
Prioritize subjects with higher urgency and more remaining topics. Distribute the study tasks across the subjects for one day.

Create a daily study plan based on the provided subjects. For each task, specify the subject and a detailed description of what should be studied. Focus on allocating a reasonable amount of study for a single day.

Ensure the output is a JSON object matching the DailyStudyPlanOutputSchema.`,
});

const generateDailyStudyPlanFlow = ai.defineFlow(
  {
    name: 'generateDailyStudyPlanFlow',
    inputSchema: DailyStudyPlanInputSchema,
    outputSchema: DailyStudyPlanOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
