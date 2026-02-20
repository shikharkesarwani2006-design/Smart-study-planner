
'use server';
/**
 * @fileOverview A context-aware chat assistant for ExamSmart.
 *
 * - chatWithAssistant - A function that handles the AI chat process.
 * - ChatWithAssistantInput - The input type for the chatWithAssistant function.
 * - ChatWithAssistantOutput - The return type for the chatWithAssistant function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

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
  prompt: `You are the ExamSmart Study Assistant, a dedicated AI tutor helping students optimize their exam preparation.

You have access to the user's current academic profile:
{{#each subjects}}
- Subject: {{{name}}}
  Progress: {{completionPercentage}}%
  Stress Level: {{stressLevel}} (deterministic score)
  Days Until Exam: {{daysLeft}}
{{/each}}

User's Question: {{{message}}}

Guidelines:
1. Use the subject data to provide personalized, data-driven advice. 
2. If a subject has a high stress level or a close deadline, prioritize it in your recommendations.
3. Keep the tone professional, encouraging, and focused on academic success.
4. If the user asks general questions, answer them but tie them back to their specific study load when relevant.
5. Be concise but insightful.

Recent History:
{{#each history}}
- {{{role}}}: {{{content}}}
{{/each}}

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
