import {z} from 'zod';

export const GenerateMatchInsightsInputSchema = z.object({
  homeTeamName: z.string().describe('The name of the home team.'),
  awayTeamName: z.string().describe('The name of the away team.'),
  matchDate: z.string().describe('The date of the match (e.g., "2024-12-25").'),
  homeTeamForm: z.string().optional().describe('The recent form of the home team, e.g., "W-D-L-W-W".'),
  awayTeamForm: z.string().optional().describe('The recent form of the away team, e.g., "W-D-L-W-W".'),
  headToHeadRecords: z.string().optional().describe('A summary of recent matches between the two teams.'),
  historicalMatchData: z.string().optional().describe('Additional historical context or data about past encounters.'),
});
export type GenerateMatchInsightsInput = z.infer<typeof GenerateMatchInsightsInputSchema>;

export const GenerateMatchInsightsOutputSchema = z.object({
  homeTeamName: z.string().describe('The name of the home team.'),
  awayTeamName: z.string().describe('The name of the away team.'),
  matchDate: z.string().describe('The date of the match (e.g., "2024-12-25").'),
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
  difficultyScore: z
    .number()
    .min(1)
    .max(10)
    .describe('A numerical score from 1 (very easy) to 10 (very hard) indicating how difficult the match is to predict.'),
  valueBet: z
    .string()
    .optional()
    .describe('A brief recommendation for a potential "value bet" if one exists, e.g., "Draw has good odds".'),
});
export type GenerateMatchInsightsOutput = z.infer<typeof GenerateMatchInsightsOutputSchema>;
