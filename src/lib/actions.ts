'use server';

import {
  generateMatchInsights,
} from '@/ai/flows/generate-match-insights';
import type { GenerateMatchInsightsInput, GenerateMatchInsightsOutput } from '@/ai/insights-schema';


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
