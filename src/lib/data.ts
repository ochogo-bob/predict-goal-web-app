import { Match } from '@/lib/types';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { addDays, subDays } from 'date-fns';

const getTeamLogo = (seed: string) => {
  const placeholder = PlaceHolderImages.find(p => p.id === seed);
  return placeholder ? { id: placeholder.id, url: placeholder.imageUrl, hint: placeholder.imageHint } : { id: 'default', url: 'https://picsum.photos/seed/default/100/100', hint: 'football logo' };
};

const now = new Date();

export const mockMatches: Match[] = [
  {
    id: 'match-1',
    homeTeam: { name: 'Manchester United', logo: getTeamLogo('man-utd-logo') },
    awayTeam: { name: 'Manchester City', logo: getTeamLogo('man-city-logo') },
    date: addDays(now, 2).toISOString(),
    status: 'upcoming',
    homeTeamForm: 'W-D-W-L-W',
    awayTeamForm: 'W-W-W-D-W',
    headToHead: 'In the last 10 meetings, Man Utd won 4, Man City won 5, and 1 was a draw.',
    historicalData: 'Man City are the reigning champions. Man Utd finished 3rd last season.',
  },
  {
    id: 'match-2',
    homeTeam: { name: 'Liverpool', logo: getTeamLogo('liverpool-logo') },
    awayTeam: { name: 'Arsenal', logo: getTeamLogo('arsenal-logo') },
    date: addDays(now, 4).toISOString(),
    status: 'upcoming',
    homeTeamForm: 'D-W-W-L-D',
    awayTeamForm: 'W-W-L-W-W',
    headToHead: 'Liverpool has a strong home record against Arsenal, winning 6 of the last 8 at Anfield.',
    historicalData: 'Arsenal has the best defense in the league this season, while Liverpool has the best attack.',
  },
  {
    id: 'match-3',
    homeTeam: { name: 'Chelsea', logo: getTeamLogo('chelsea-logo') },
    awayTeam: { name: 'Tottenham Hotspur', logo: getTeamLogo('tottenham-logo') },
    date: addDays(now, 5).toISOString(),
    status: 'upcoming',
    homeTeamForm: 'L-D-L-W-D',
    awayTeamForm: 'W-L-D-W-L',
    headToHead: 'Chelsea are unbeaten in their last 7 matches against Tottenham.',
    historicalData: 'Both teams are competing for a top 4 spot.',
  },
  {
    id: 'match-4',
    homeTeam: { name: 'Arsenal', logo: getTeamLogo('arsenal-logo') },
    awayTeam: { name: 'Manchester United', logo: getTeamLogo('man-utd-logo') },
    date: subDays(now, 3).toISOString(),
    status: 'finished',
    result: { homeScore: 3, awayScore: 1 },
    homeTeamForm: 'W-W-W-D-W',
    awayTeamForm: 'L-W-D-W-L',
    headToHead: 'Matches between these two are often high-scoring.',
    historicalData: 'A classic Premier League rivalry.',
  },
  {
    id: 'match-5',
    homeTeam: { name: 'Manchester City', logo: getTeamLogo('man-city-logo') },
    awayTeam: { name: 'Liverpool', logo: getTeamLogo('liverpool-logo') },
    date: subDays(now, 7).toISOString(),
    status: 'finished',
    result: { homeScore: 2, awayScore: 2 },
    homeTeamForm: 'D-W-W-W-W',
    awayTeamForm: 'D-D-W-W-W',
    headToHead: 'Recent matches have been very tight and tactical.',
    historicalData: 'The two title contenders from last season face off.',
  },
];

// Mock function to simulate fetching data
export const getMatches = async (): Promise<Match[]> => {
  return Promise.resolve(mockMatches);
};

export const getMatchById = async (id: string): Promise<Match | undefined> => {
  return Promise.resolve(mockMatches.find(match => match.id === id));
};
