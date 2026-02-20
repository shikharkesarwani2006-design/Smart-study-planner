'use server';
/**
 * @fileOverview A context-aware chat assistant for ExamSmart.
 *
 * - chatWithAssistant - A function that handles the AI chat process.
 * - ChatWithAssistantInput - The input type for the chatWithAssistant function.
 * - ChatWithAssistantOutput - The return type for the chatWithAssistant function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const SubjectContextSchema = z.object({
  name: z.string(),
  completionPercentage: z.number(),
  stressLevel: z.number(),
  daysLeft: z.number(),
});

const ChatWithAssistantInputSchema = z.object({
  message: z.string().describe('The user message to respond to.'),
  subjects: z.array(SubjectContextSchema).describe('The user\'s current subject context for personalized advice.'),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string(),
  })).optional().describe('The recent message history for context.'),
});
export type ChatWithAssistantInput = z.infer<typeof ChatWithAssistantInputSchema>;

const ChatWithAssistantOutputSchema = z.object({
  text: z.string().describe('The AI response text.'),
});
export type ChatWithAssistantOutput = z.infer<typeof ChatWithAssistantOutputSchema>;

export async function chatWithAssistant(input: ChatWithAssistantInput): Promise<ChatWithAssistantOutput> {
  return chatWithAssistantFlow(input);
}

const prompt = ai.definePrompt({
  name: 'chatWithAssistantPrompt',
  input: { schema: ChatWithAssistantInputSchema },
  output: { schema: ChatWithAssistantOutputSchema },
  prompt: `You are an AI academic mentor. 
Here is the student's current academic data: 

{{#each subjects}}
- Subject: {{{name}}}
  Mastery: {{completionPercentage}}%
  Stress Level: {{stressLevel}} (higher means more pressure)
  Timeline: {{daysLeft}} days until exam
{{/each}}

Guidelines:
1. You are a professional academic mentor focused on student success.
2. Give strategic advice based on the mastery levels, stress levels, and proximity to exams provided above.
3. If a student is stressed or has a deadline very close, provide calming but actionable study strategies.
4. Keep the tone encouraging, high-performance, and insightful.
5. Be concise but structured in your responses.

Recent History:
{{#each history}}
- {{{role}}}: {{{content}}}
{{/each}}

User's Question: {{{message}}}

Response:`,
});

const chatWithAssistantFlow = ai.defineFlow(
  {
    name: 'chatWithAssistantFlow',
    inputSchema: ChatWithAssistantInputSchema,
    outputSchema: ChatWithAssistantOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error('Failed to generate assistant response.');
    }
    return output;
  }
);
