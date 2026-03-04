import type { User as FirebaseUser } from 'firebase/auth';

export interface Team {
  name: string;
  logo: {
    id: string;
    url: string;
    hint: string;
  };
}

export interface TeamSeasonStats {
  avgGoalsFor: number;
  cleanSheetPercentage: number;
  bttsPercentage: number;
  form: string;
}

export interface Match {
  id: string;
  source: 'API-Football' | 'football-data.org' | 'Mock Data' | 'Mock Search' | 'Mock Search Fallback';
  homeTeam: Team;
  awayTeam: Team;
  date: string; // ISO 8601 format
  status: 'upcoming' | 'finished' | 'live';
  result?: {
    homeScore: number;
    awayScore: number;
  };
  league?: string;
  leagueId?: string;
  country?: string;
  // Data for AI Insights
  homeTeamForm: string; // e.g., "W-D-L-W-W"
  awayTeamForm: string;
  headToHead: string; // e.g., "5 wins for Home, 3 for Away, 2 Draws"
  historicalData: string; // Other relevant stats
  keyInjuriesAndSuspensions: string[]; // New field for detailed analysis
  homeTeamStats?: TeamSeasonStats;
  awayTeamStats?: TeamSeasonStats;
}

export interface Prediction {
  id: string;
  userId: string;
  matchId: string;
  predictedOutcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';
  predictedScore?: {
    home: number;
    away: number;
  };
  createdAt: string; // ISO 8601 format
  isCorrect?: boolean;
}

export type AppUser = FirebaseUser;
