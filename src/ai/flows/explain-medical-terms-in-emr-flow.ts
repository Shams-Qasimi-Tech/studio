'use server';
/**
 * @fileOverview An AI agent that explains complex medical terms in plain language.
 *
 * - explainMedicalTerm - A function that handles the medical term explanation process.
 * - ExplainMedicalTermInput - The input type for the explainMedicalTerm function.
 * - ExplainMedicalTermOutput - The return type for the explainMedicalTerm function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExplainMedicalTermInputSchema = z.object({
  medicalTerm: z
    .string()
    .describe('A complex medical term, diagnosis, or prescription to be explained.'),
});
export type ExplainMedicalTermInput = z.infer<typeof ExplainMedicalTermInputSchema>;

const ExplainMedicalTermOutputSchema = z.object({
  explanation: z.string().describe('A concise, easy-to-understand explanation of the medical term in plain language.'),
});
export type ExplainMedicalTermOutput = z.infer<typeof ExplainMedicalTermOutputSchema>;

export async function explainMedicalTerm(input: ExplainMedicalTermInput): Promise<ExplainMedicalTermOutput> {
  return explainMedicalTermFlow(input);
}

const prompt = ai.definePrompt({
  name: 'explainMedicalTermPrompt',
  input: {schema: ExplainMedicalTermInputSchema},
  output: {schema: ExplainMedicalTermOutputSchema},
  prompt: `You are an expert medical explainer. Your task is to take a complex medical term, diagnosis, or prescription and provide a concise, easy-to-understand explanation for a general audience. The explanation should be in plain language, avoiding jargon where possible. Focus on what the term means, why it's relevant, and what a patient or non-medical professional needs to know.

Medical Term: {{{medicalTerm}}}

Provide the explanation in the 'explanation' field of the JSON output.`,
});

const explainMedicalTermFlow = ai.defineFlow(
  {
    name: 'explainMedicalTermFlow',
    inputSchema: ExplainMedicalTermInputSchema,
    outputSchema: ExplainMedicalTermOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
