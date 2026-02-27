'use server';
/**
 * @fileOverview A Genkit flow for generating AI-powered football match insights and probability predictions.
 *
 * - generateMatchInsights - A function that handles the generation of match insights.
 * - GenerateMatchInsightsInput - The input type for the generateMatchInsights function.
 * - GenerateMatchInsightsOutput - The return type for the generateMatchInsights function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateMatchInsightsInputSchema = z.object({
  homeTeamName: z.string().describe('The name of the home team.'),
  awayTeamName: z.string().describe('The name of the away team.'),
  matchDate: z.string().describe('The date of the match (e.g., "2024-12-25").'),
  homeTeamForm: z
    .string()
    .describe('Summary of the home team\'s recent performance and form (e.g., "W-D-L-W-W").'),
  awayTeamForm: z
    .string()
    .describe('Summary of the away team\'s recent performance and form (e.g., "L-L-D-W-L").'),
  headToHeadRecords: z
    .string()
    .describe('Summary of historical head-to-head results between the two teams.'),
  historicalMatchData: z
    .string()
    .describe('Other relevant historical match data, league positions, goal statistics, etc.'),
});
export type GenerateMatchInsightsInput = z.infer<typeof GenerateMatchInsightsInputSchema>;

const GenerateMatchInsightsOutputSchema = z.object({
  insights: z
    .string()
    .describe('A detailed textual analysis and insights for the match outcome.'),
  homeWinProbability: z
    .number()
    .min(0)
    .max(100)
    .describe('The predicted probability (0-100) of the home team winning.'),
  drawProbability: z
    .number()
    .min(0)
    .max(100)
    .describe('The predicted probability (0-100) of a draw.'),
  awayWinProbability: z
    .number()
    .min(0)
    .max(100)
    .describe('The predicted probability (0-100) of the away team winning.'),
  predictedOutcome: z
    .enum(['Home Win', 'Draw', 'Away Win'])
    .describe('The most likely outcome of the match.'),
  confidenceLevel: z
    .enum(['High', 'Medium', 'Low'])
    .describe('The confidence level of the prediction.'),
});
export type GenerateMatchInsightsOutput = z.infer<typeof GenerateMatchInsightsOutputSchema>;

const generateMatchInsightsPrompt = ai.definePrompt({
  name: 'generateMatchInsightsPrompt',
  input: { schema: GenerateMatchInsightsInputSchema },
  output: { schema: GenerateMatchInsightsOutputSchema },
  prompt: `You are an expert football match analyst. Your task is to provide informed insights and probability predictions for an upcoming match, considering various data points.\n\nAnalyze the following information for the match between {{{homeTeamName}}} and {{{awayTeamName}}} on {{{matchDate}}}:\n\nHome Team Form ({{{homeTeamName}}}):\n{{{homeTeamForm}}}\n\nAway Team Form ({{{awayTeamName}}}):\n{{{awayTeamForm}}}\n\nHead-to-Head Records:\n{{{headToHeadRecords}}}\n\nHistorical Match Data (Other relevant statistics):\n{{{historicalMatchData}}}\n\nBased on this data, provide a comprehensive analysis, including:\n1.  Key insights and factors influencing the match outcome.\n2.  Predicted probabilities for Home Win, Draw, and Away Win (sum must be 100).\n3.  The most likely predicted outcome.\n4.  Your confidence level in this prediction.\n\nEnsure your output is a JSON object strictly conforming to the GenerateMatchInsightsOutputSchema.\n`,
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
