import { Match } from '@/lib/types';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { addDays, subDays } from 'date-fns';

const getTeamLogo = (seed: string) => {
  const placeholder = PlaceHolderImages.find(p => p.id === seed);
  return placeholder ? { id: placeholder.id, url: placeholder.imageUrl, hint: placeholder.imageHint } : { id: 'default', url: 'https://picsum.photos/seed/default/100/100', hint: 'football logo' };
};

const now = new Date();

// This mock data is now used as a fallback if the API fails.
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
    league: 'Premier League',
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
    league: 'Premier League',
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
    league: 'Premier League',
  },
];

const API_URL = 'https://v3.football.api-sports.io';
const API_KEY = process.env.NEXT_PUBLIC_FOOTBALL_API_KEY;

// Maps the status from the API to the status used in our app.
const mapApiStatus = (apiStatus: string): Match['status'] => {
  const finishedStatuses = ['FT', 'AET', 'PEN'];
  const upcomingStatuses = ['NS', 'TBD'];
  const liveStatuses = ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'SUSP', 'INT'];

  if (finishedStatuses.includes(apiStatus)) return 'finished';
  if (upcomingStatuses.includes(apiStatus)) return 'upcoming';
  if (liveStatuses.includes(apiStatus) || apiStatus === 'LIVE') return 'live';
  
  return 'upcoming'; // Default to upcoming for other statuses
};

// Transforms the complex API response into our simple Match type.
const transformMatches = (fixtures: any[]): Match[] => {
    if (!fixtures) return [];
    return fixtures.map((fixture: any) => {
        const mockMatch = mockMatches.find(m => 
            m.homeTeam.name === fixture.teams.home.name || 
            m.awayTeam.name === fixture.teams.away.name
        );
        return {
            id: String(fixture.fixture.id),
            homeTeam: {
                name: fixture.teams.home.name,
                logo: {
                    id: String(fixture.teams.home.id),
                    url: fixture.teams.home.logo,
                    hint: 'football club logo'
                }
            },
            awayTeam: {
                name: fixture.teams.away.name,
                logo: {
                    id: String(fixture.teams.away.id),
                    url: fixture.teams.away.logo,
                    hint: 'football club logo'
                }
            },
            date: fixture.fixture.date,
            status: mapApiStatus(fixture.fixture.status.short),
            result: fixture.score.fulltime.home !== null ? {
                homeScore: fixture.score.fulltime.home,
                awayScore: fixture.score.fulltime.away
            } : undefined,
            league: fixture.league.name,
            // Populate AI data from mock data to enable the feature
            homeTeamForm: mockMatch?.homeTeamForm || 'W-D-L-W-W',
            awayTeamForm: mockMatch?.awayTeamForm || 'D-W-L-W-L',
            headToHead: mockMatch?.headToHead || 'In 5 previous meetings, results have been varied.',
            historicalData: mockMatch?.historicalData || 'Both teams are in the top half of the table.',
        };
    });
};


// Fetches match data from the API-Football endpoint.
export const getMatches = async (): Promise<Match[]> => {
  // Fallback to mock data if API key is not provided
  if (!API_KEY || API_KEY === '2db36d61f6610e865d6afbfa15a71eaf') {
    console.warn("API-FOOTBALL key not found or is a placeholder. Falling back to mock data. Please add NEXT_PUBLIC_FOOTBALL_API_KEY to your .env file.");
    return Promise.resolve(mockMatches);
  }

  // Fetch data for the English Premier League for the current season.
  // A football season (e.g., 2023-2024) is referred to by its starting year (2023).
  // If the current month is before July (e.g. Jan-Jun), the season started last year.
  const PREMIER_LEAGUE_ID = 39;
  const now = new Date();
  const currentMonth = now.getMonth(); // 0-indexed (January is 0)
  const currentYear = now.getFullYear();
  const season = currentMonth < 7 ? currentYear - 1 : currentYear;

  try {
    const response = await fetch(`${API_URL}/fixtures?league=${PREMIER_LEAGUE_ID}&season=${season}`, {
      headers: {
        'x-apisports-key': API_KEY,
        'x-rapidapi-host': 'v3.football.api-sports.io'
      }
    });

    if (!response.ok) {
      console.error("Failed to fetch matches from API-Football, status:", response.status, response.statusText);
      return mockMatches; // Return mock data on HTTP error
    }

    const data = await response.json();

    // Check for API-specific errors. The API returns an empty errors object/array on some failures.
    const hasErrors = data.errors && (Array.isArray(data.errors) ? data.errors.length > 0 : Object.keys(data.errors).length > 0);
    
    if (hasErrors || data.results === 0) {
      console.error('API-Football error or no results:', data.errors);
      if(data.results === 0) {
        console.warn('API-Football returned 0 results. This may be due to an invalid API key, plan restrictions, or no matches for the query.');
      }
      return mockMatches; // Return mock data on API error or if no matches are found
    }

    // Transform the complex API response into our simple Match type.
    return transformMatches(data.response);

  } catch (error) {
    console.error("Error fetching or transforming match data:", error);
    return mockMatches; // Return mock data on any exception
  }
};

// Fetches a single match by its ID.
export const getMatchById = async (id: string): Promise<Match | undefined> => {
  const allMatches = await getMatches();
  return allMatches.find(match => match.id === id);
};
