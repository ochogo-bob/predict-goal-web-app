import { Match, TeamSeasonStats } from '@/lib/types';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { addDays, subDays } from 'date-fns';
import type { CountryLeagueData } from '@/components/dashboard/country-league-filter';

const getTeamLogo = (seed: string) => {
  const placeholder = PlaceHolderImages.find(p => p.id === seed);
  return placeholder ? { id: placeholder.id, url: placeholder.imageUrl, hint: placeholder.imageHint } : { id: 'default', url: 'https://picsum.photos/seed/default/100/100', hint: 'football logo' };
};

const now = new Date();

// This mock data is now used as a fallback if the API fails.
export const mockMatches: Match[] = [
  // Premier League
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
    country: 'England',
    keyInjuriesAndSuspensions: ['Marcus Rashford (Out)', 'Kevin De Bruyne (Questionable)'],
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
    country: 'England',
    keyInjuriesAndSuspensions: ['Bukayo Saka (Fit)', 'Mohamed Salah (Fit)'],
  },
  // La Liga
  {
    id: 'match-3',
    homeTeam: { name: 'Real Madrid', logo: getTeamLogo('real-madrid-logo') },
    awayTeam: { name: 'Barcelona', logo: getTeamLogo('barcelona-logo') },
    date: addDays(now, 3).toISOString(),
    status: 'upcoming',
    homeTeamForm: 'W-W-W-W-D',
    awayTeamForm: 'W-D-W-W-L',
    headToHead: 'The classic "El Clásico". Real Madrid has won 3 of the last 5 encounters.',
    historicalData: 'Two of the most successful clubs in football history.',
    league: 'La Liga',
    country: 'Spain',
    keyInjuriesAndSuspensions: ['Jude Bellingham (Suspended)', 'Frenkie de Jong (Out)'],
  },
  // Serie A
  {
    id: 'match-5',
    homeTeam: { name: 'Juventus', logo: getTeamLogo('juventus-logo') },
    awayTeam: { name: 'Inter Milan', logo: getTeamLogo('bayern-munich-logo') }, // using bayern as a placeholder for inter
    date: addDays(now, 5).toISOString(),
    status: 'upcoming',
    homeTeamForm: 'D-L-W-D-W',
    awayTeamForm: 'W-W-W-W-W',
    headToHead: 'The "Derby d\'Italia". Inter has been dominant in recent seasons.',
    historicalData: 'Inter are the current Serie A champions.',
    league: 'Serie A',
    country: 'Italy',
    keyInjuriesAndSuspensions: [],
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
    country: 'England',
    keyInjuriesAndSuspensions: [],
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
            leagueId: String(fixture.league.id),
            country: fixture.league.country,
            // Populate AI data from mock data to enable the feature
            homeTeamForm: mockMatch?.homeTeamForm || 'W-D-L-W-W',
            awayTeamForm: mockMatch?.awayTeamForm || 'D-W-L-W-L',
            headToHead: mockMatch?.headToHead || 'In 5 previous meetings, results have been varied.',
            historicalData: mockMatch?.historicalData || 'Both teams are in the top half of the table.',
            keyInjuriesAndSuspensions: mockMatch?.keyInjuriesAndSuspensions || [],
        };
    });
};


// Fetches match data from the API-Football endpoint for a given set of leagues.
export const getMatches = async (leagueIds: string[]): Promise<Match[]> => {
  if (!API_KEY || API_KEY === '2db36d61f6610e865d6afbfa15a71eaf') {
    console.warn("API-FOOTBALL key not found or is a placeholder. Falling back to mock data.");
    return Promise.resolve(mockMatches);
  }
  
  if (leagueIds.length === 0) {
    return [];
  }

  try {
    const fetchFixtures = async (endpoint: string) => {
        const response = await fetch(`${API_URL}/fixtures?${endpoint}`, {
             headers: {
                'x-apisports-key': API_KEY,
                'x-rapidapi-host': 'v3.football.api-sports.io'
            }
        });
        if (!response.ok) {
            console.error(`Failed to fetch matches for endpoint ${endpoint}, status: ${response.status}`);
            return [];
        }
        const data = await response.json();
        const hasErrors = data.errors && (Array.isArray(data.errors) ? data.errors.length > 0 : Object.keys(data.errors).length > 0);

        if (hasErrors || data.results === 0) {
            if (data.results === 0) {
                // This is common if a league has no matches in the given range, not necessarily an error.
            } else {
                console.error(`API-Football error for endpoint ${endpoint}:`, data.errors);
            }
            return [];
        }
        return data.response;
    };
    
    const leaguePromises = leagueIds.flatMap(leagueId => [
        fetchFixtures(`league=${leagueId}&last=10`), // Get last 10 finished matches
        fetchFixtures(`league=${leagueId}&next=10`),  // Get next 10 upcoming matches
    ]);

    const allFixturesArrays = await Promise.all(leaguePromises);
    const allFixtures = allFixturesArrays.flat();

    if (allFixtures.length === 0) {
      console.warn("No matches found for any of the selected leagues after fetching.");
      return [];
    }

    // Use a Map to remove duplicate fixtures by ID, just in case
    const uniqueFixtures = new Map();
    allFixtures.forEach(fixture => {
        uniqueFixtures.set(fixture.fixture.id, fixture);
    });

    return transformMatches(Array.from(uniqueFixtures.values()));

  } catch (error) {
    console.error("Error fetching or transforming match data:", error);
    return mockMatches; // Return mock data on any exception
  }
};

// Fetches all current leagues and groups them by country for the filter component.
export const getLeaguesGroupedByCountry = async (): Promise<CountryLeagueData[]> => {
    if (!API_KEY || API_KEY === '2db36d61f6610e865d6afbfa15a71eaf') {
        console.warn("API key not available, returning empty array for leagues.");
        return [];
    }
    try {
        const response = await fetch(`${API_URL}/leagues?current=true`, {
            headers: { 'x-apisports-key': API_KEY }
        });
        if (!response.ok) {
            console.error(`Failed to fetch leagues, status: ${response.status}`);
            return [];
        }
        const data = await response.json();
        if ((data.errors && Object.keys(data.errors).length > 0) || data.results === 0) {
            console.error('API error fetching leagues:', data.errors);
            return [];
        }

        const countryMap = new Map<string, CountryLeagueData>();

        for (const item of data.response) {
            const countryName = item.country.name;
            if (!countryMap.has(countryName)) {
                countryMap.set(countryName, {
                    name: countryName,
                    flag: item.country.flag,
                    leagues: [],
                    matchCount: 0 // This can be updated later if needed
                });
            }

            countryMap.get(countryName)!.leagues.push({
                id: String(item.league.id),
                name: item.league.name,
                logo: item.league.logo,
                type: item.league.type,
            });
        }
        
        return Array.from(countryMap.values());

    } catch (error) {
        console.error("Error fetching leagues for filter:", error);
        return [];
    }
};


const getTeamSeasonStats = async (teamId: number, leagueId: number, season: number): Promise<TeamSeasonStats | null> => {
    if (!API_KEY || API_KEY === '2db36d61f6610e865d6afbfa15a71eaf') {
        console.warn("API key not available for team stats, returning null.");
        return null;
    }
    try {
        const response = await fetch(`${API_URL}/teams/statistics?team=${teamId}&league=${leagueId}&season=${season}`, {
            headers: {
                'x-apisports-key': API_KEY,
            }
        });
        if (!response.ok) {
            console.error(`Failed to fetch stats for team ${teamId}, status: ${response.status}`);
            return null;
        }
        const data = await response.json();
        if ((data.errors && Object.keys(data.errors).length > 0 && !Array.isArray(data.errors)) || (Array.isArray(data.errors) && data.errors.length > 0)) {
            console.error(`API-Football error for team stats ${teamId}:`, data.errors);
            return null;
        }
        if (!data.response) {
            return null;
        }

        const stats = data.response;
        const played = stats.fixtures.played.total;
        const bttsYes = stats.btts.yes.total;
        const bttsNo = stats.btts.no.total;

        return {
            avgGoalsFor: parseFloat(stats.goals.for.average.total) || 0,
            cleanSheetPercentage: played > 0 ? (stats.clean_sheet.total / played) * 100 : 0,
            bttsPercentage: (bttsYes + bttsNo > 0) ? (bttsYes / (bttsYes + bttsNo)) * 100 : 0,
            form: stats.form,
        };

    } catch (error) {
        console.error(`Error fetching team stats for team ${teamId}:`, error);
        return null;
    }
}

// Fetches a single match by its ID from the API, then enhances it with detailed stats.
export const getMatchById = async (id: string): Promise<Match | undefined> => {
  if (!API_KEY || API_KEY === '2db36d61f6610e865d6afbfa15a71eaf') {
      console.warn("API key not available for getMatchById, falling back to mock data.");
      return mockMatches.find(match => match.id === id);
  }

  try {
      const response = await fetch(`${API_URL}/fixtures?id=${id}`, {
          headers: {
              'x-apisports-key': API_KEY,
          }
      });
       if (!response.ok) {
            console.error(`Failed to fetch match ${id}, status: ${response.status}`);
            return mockMatches.find(match => match.id === id); // Fallback
        }
        const data = await response.json();
        if ((data.errors && Object.keys(data.errors).length > 0 && !Array.isArray(data.errors)) || (Array.isArray(data.errors) && data.errors.length > 0) || data.results === 0) {
            console.error(`API-Football error for match ${id}:`, data.errors);
            return mockMatches.find(match => match.id === id); // Fallback
        }

      const transformedMatch = transformMatches(data.response)[0];

      if (!transformedMatch || !transformedMatch.leagueId) return transformedMatch;

      const now = new Date();
      const season = now.getMonth() < 7 ? now.getFullYear() - 1 : now.getFullYear();

      const [homeStats, awayStats] = await Promise.all([
          getTeamSeasonStats(parseInt(transformedMatch.homeTeam.logo.id), parseInt(transformedMatch.leagueId), season),
          getTeamSeasonStats(parseInt(transformedMatch.awayTeam.logo.id), parseInt(transformedMatch.leagueId), season)
      ]);

      if (homeStats) {
          transformedMatch.homeTeamStats = homeStats;
          transformedMatch.homeTeamForm = homeStats.form;
      }
      if (awayStats) {
          transformedMatch.awayTeamStats = awayStats;
          transformedMatch.awayTeamForm = awayStats.form;
      }

      return transformedMatch;

  } catch (error) {
      console.error(`Error fetching match by ID ${id}:`, error);
      return mockMatches.find(match => match.id === id); // Fallback on any exception
  }
};
