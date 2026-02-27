'use server';

import {
  generateMatchInsights,
  type GenerateMatchInsightsInput,
  type GenerateMatchInsightsOutput,
} from '@/ai/flows/generate-match-insights';

export async function getAIInsights(
  input: GenerateMatchInsightsInput
): Promise<GenerateMatchInsightsOutput> {
  try {
    const insights = await generateMatchInsights(input);
    return insights;
  } catch (error) {
    console.error('Error generating AI insights:', error);
    throw new Error('Failed to get AI insights. Please try again later.');
  }
}
