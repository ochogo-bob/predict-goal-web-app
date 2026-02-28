'use server';
/**
 * @fileOverview A Genkit flow for generating AI-powered football match insights and probability predictions.
 *
 * - generateMatchInsights - A function that handles the generation of match insights.
 * - GenerateMatchInsightsInput - The input type for the generateMatchInsights function.
 * - GenerateMatchInsightsOutput - The return type for the generateMatchInsights function.
 */

import {ai} from '@/ai/genkit';
import { GenerateMatchInsightsInputSchema, GenerateMatchInsightsOutputSchema, GenerateMatchInsightsInput, GenerateMatchInsightsOutput } from '@/ai/insights-schema';

const generateMatchInsightsPrompt = ai.definePrompt({
  name: 'generateMatchInsightsPrompt',
  input: { schema: GenerateMatchInsightsInputSchema },
  output: { schema: GenerateMatchInsightsOutputSchema },
  prompt: `You are an expert football match analyst. Your task is to provide informed insights and probability predictions for an upcoming match, considering various data points.\n\nAnalyze the following information for the match between {{{homeTeamName}}} and {{{awayTeamName}}} on {{{matchDate}}}:\n\nHome Team Form ({{{homeTeamName}}}):\n{{{homeTeamForm}}}\n\nAway Team Form ({{{awayTeamName}}}):\n{{{awayTeamForm}}}\n\nHead-to-Head Records:\n{{{headToHeadRecords}}}\n\nHistorical Match Data (Other relevant statistics):\n{{{historicalMatchData}}}\n\nBased on this data, provide a comprehensive analysis, including:\n1. Key insights and factors influencing the match outcome.\n2. Predicted probabilities for Home Win, Draw, and Away Win (sum must be 100).\n3. The most likely predicted outcome.\n4. Your confidence level in this prediction.\n5. A match difficulty score from 1 (very easy to predict) to 10 (very difficult to predict).\n6. A brief "value bet" suggestion if you spot an opportunity, otherwise this can be omitted.\n\nEnsure your output is a JSON object strictly conforming to the GenerateMatchInsightsOutputSchema.\n`,
});

const generateMatchInsightsFlow = ai.defineFlow(
  {
    name: 'generateMatchInsightsFlow',
    inputSchema: GenerateMatchInsightsInputSchema,
    outputSchema: GenerateMatchInsightsOutputSchema,
  },
  async (input) => {
    const { output } = await generateMatchInsightsPrompt(input);
    if (!output) {
      throw new Error('Failed to generate match insights.');
    }
    return output;
  }
);

export async function generateMatchInsights(
  input: GenerateMatchInsightsInput
): Promise<GenerateMatchInsightsOutput> {
  return generateMatchInsightsFlow(input);
}
