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
  source: 'espn' | 'football-data' | 'api-football' | 'thesportsdb' | 'cached-insight' | 'unknown';
  homeTeam: Team;
  awayTeam: Team;
  date: string; // ISO 8601 format
  status: 'upcoming' | 'finished' | 'live' | 'unknown';
  rawStatus?: string;
  elapsed?: number | string;
  result?: {
    homeScore: number;
    awayScore: number;
  };
  league?: string;
  leagueId?: string;
  country?: string;
  // Data for AI Insights
  homeTeamForm?: string;
  awayTeamForm?: string;
  headToHead?: string;
  historicalData?: string;
  keyInjuriesAndSuspensions?: string[];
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
