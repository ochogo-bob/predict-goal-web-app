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
  prompt: `You are an expert football match analyst. Your task is to provide informed insights and probability predictions for an upcoming match.

## Match Details
- **Home Team:** {{{homeTeamName}}}
- **Away Team:** {{{awayTeamName}}}
- **Date:** {{{matchDate}}}

## Available Data
{{#if homeTeamForm}}
- **Home Team Form (Last 5):** {{{homeTeamForm}}}
{{/if}}
{{#if awayTeamForm}}
- **Away Team Form (Last 5):** {{{awayTeamForm}}}
{{/if}}
{{#if headToHeadRecords}}
- **Head-to-Head Record:** {{{headToHeadRecords}}}
{{/if}}
{{#if historicalMatchData}}
- **Historical Context:** {{{historicalMatchData}}}
{{/if}}

## Your Task
Based on your general knowledge and **giving significant weight to the provided data above**, provide a comprehensive analysis including:
1.  **Key Insights:** A detailed textual analysis of the factors influencing the match outcome. Mention the provided form and H2H data in your analysis.
2.  **Predicted Probabilities:** Your calculated probabilities for a Home Win, Draw, and Away Win. The sum must equal 100.
3.  **Predicted Outcome:** The single most likely outcome.
4.  **Confidence Level:** Your confidence in this prediction (High, Medium, or Low).
5.  **Prediction Difficulty:** A numerical score from 1 (very easy) to 10 (very difficult) indicating how hard the match is to predict.
6.  **Value Bet Suggestion:** A brief "value bet" suggestion if you spot a market inefficiency (e.g., "Draw has good odds"). Omit if no clear value exists.

Ensure your output is a JSON object strictly conforming to the GenerateMatchInsightsOutputSchema. Do not include the homeTeamName, awayTeamName, or matchDate in your generated JSON output.
`,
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
    // Combine the LLM's analysis with the input data to form the complete output
    return {
      ...output,
      homeTeamName: input.homeTeamName,
      awayTeamName: input.awayTeamName,
      matchDate: input.matchDate,
    };
  }
);

export async function generateMatchInsights(
  input: GenerateMatchInsightsInput
): Promise<GenerateMatchInsightsOutput> {
  return generateMatchInsightsFlow(input);
}
