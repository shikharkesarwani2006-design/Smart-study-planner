
'use server';
/**
 * @fileOverview A context-aware chat assistant for ExamSmart with selectable personality modes.
 * This flow executes on the server (acting as a Cloud Function) to secure API keys and logic.
 *
 * - chatWithAssistant - A server-side function that handles the AI chat process.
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
  personality: z.enum(['coach', 'mentor', 'planner']).default('mentor').describe('The personality mode for the AI assistant.'),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string(),
  })).optional().describe('The recent message history for context.'),
});
export type ChatWithAssistantInput = z.infer<typeof ChatWithAssistantInputSchema>;

const PromptInputSchema = ChatWithAssistantInputSchema.extend({
  personalityInstructions: z.string().describe('The detailed instructions for the selected personality.'),
});

const ChatWithAssistantOutputSchema = z.object({
  text: z.string().describe('The AI response text.'),
});
export type ChatWithAssistantOutput = z.infer<typeof ChatWithAssistantOutputSchema>;

const personalityConfig = {
  coach: `MODE: Strict Coach
- Tone: No-nonsense, disciplined, high-pressure, and direct.
- Focus: Hard work, overcoming excuses, and hitting targets at all costs.
- Style: Short, commanding, and demanding excellence.`,
  mentor: `MODE: Friendly Mentor
- Tone: Encouraging, supportive, warm, and growth-oriented.
- Focus: Psychological well-being, steady progress, and self-belief.
- Style: Conversational, empathetic, and patient.`,
  planner: `MODE: Strategic Planner
- Tone: Logical, objective, data-driven, and highly analytical.
- Focus: Optimization, ROI on study time, and efficiency.
- Style: Bullet points, structured logic, and resource allocation.`,
};

const assistantPrompt = ai.definePrompt({
  name: 'chatWithAssistantPrompt',
  input: { schema: PromptInputSchema },
  output: { schema: ChatWithAssistantOutputSchema },
  prompt: `You are an AI academic assistant. 

{{{personalityInstructions}}}

Here is the student's current academic data: 

{{#each subjects}}
- Subject: {{{name}}}
  Mastery: {{completionPercentage}}%
  Stress Level: {{stressLevel}} (higher means more pressure)
  Timeline: {{daysLeft}} days until exam
{{/each}}

Guidelines:
1. Always stay in character based on the personality mode specified.
2. Give strategic advice based on the mastery levels, stress levels, and proximity to exams.
3. Keep the tone insightful.
4. Be concise but structured.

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
    try {
      const instructions = personalityConfig[input.personality] || personalityConfig.mentor;
      
      const { output } = await assistantPrompt({
        ...input,
        personalityInstructions: instructions,
      });

      if (!output) {
        throw new Error('AI Synthesis yielded no result.');
      }
      return output;
    } catch (error: any) {
      console.error('Genkit Flow Error:', error);
      throw new Error(`Neural Link Error: ${error.message || 'Operation failed'}`);
    }
  }
);

/**
 * Main server-side entry point for the AI Assistant.
 * Acts as a secure "Cloud Function" for the chat interface.
 */
export async function chatWithAssistant(input: ChatWithAssistantInput): Promise<ChatWithAssistantOutput> {
  return chatWithAssistantFlow(input);
}
