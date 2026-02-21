'use server';
/**
 * @fileOverview A data-aware academic mentor chat assistant for ExamSmart.
 * This flow executes on the server to secure API keys and provide structured academic coaching.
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

const ChatWithAssistantOutputSchema = z.object({
  priorityFocus: z.string().describe('The most urgent task or topic for the student to focus on right now.'),
  weeklyStrategy: z.string().describe('A high-level strategic approach for the student for the upcoming 7 days.'),
  stressManagementTip: z.string().describe('A specific, actionable tip to manage current stress levels based on workload.'),
  conversationalResponse: z.string().describe('A natural, conversational response to the user\'s message.'),
});
export type ChatWithAssistantOutput = z.infer<typeof ChatWithAssistantOutputSchema>;

const personalityConfig = {
  coach: `MODE: Strict Coach
- Tone: Disciplined, direct, and high-performance focused.
- Strategy: Prioritize intensity and efficiency. No excuses.`,
  mentor: `MODE: Academic Mentor
- Tone: Wise, supportive, and balanced.
- Strategy: Long-term growth, deep understanding, and sustainable habits.`,
  planner: `MODE: Strategic Planner
- Tone: Analytical, logical, and resource-focused.
- Strategy: Optimization of time, data-driven prioritization, and structural logic.`,
};

const assistantPrompt = ai.definePrompt({
  name: 'chatWithAssistantPrompt',
  input: { schema: ChatWithAssistantInputSchema.extend({ personalityInstructions: z.string() }) },
  output: { schema: ChatWithAssistantOutputSchema },
  prompt: `You are a premium AI Academic Mentor. Your goal is to guide the student towards exam success using their real-time data.

{{{personalityInstructions}}}

### STUDENT ACADEMIC CONTEXT:
{{#each subjects}}
- {{{name}}} ({{{completionPercentage}}}% Mastered)
  Current Stress: {{{stressLevel}}} / 20
  Exam in: {{{daysLeft}}} days
{{/each}}

### GUIDELINES:
1. Analyze the subjects provided. Identify the one with the highest stress or nearest exam with low completion.
2. Provide structured advice in four parts:
   - Priority Focus: What should they do FIRST?
   - Weekly Strategy: How should they structure their next 7 days?
   - Stress Management: A specific tip based on their workload stress.
   - Conversational Response: A natural reply to their query: "{{{message}}}"

Recent Conversation:
{{#each history}}
- {{{role}}}: {{{content}}}
{{/each}}

User's Input: {{{message}}}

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
        throw new Error('AI Analysis yielded no result.');
      }
      return output;
    } catch (error: any) {
      console.error('Genkit Flow Error:', error);
      throw new Error(`AI Communication Error: ${error.message || 'Operation failed'}`);
    }
  }
);

export async function chatWithAssistant(input: ChatWithAssistantInput): Promise<ChatWithAssistantOutput> {
  return chatWithAssistantFlow(input);
}
