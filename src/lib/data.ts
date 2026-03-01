import { Match, TeamSeasonStats } from '@/lib/types';
import type { CountryLeagueData } from '@/components/dashboard/country-league-filter';
import { mockLeaguesGroupedByCountry, mockMatches } from './mock-data';

// --- API-Football Configuration ---
const API_URL_AF = 'https://v3.football.api-sports.io';
const API_KEY_AF = process.env.NEXT_PUBLIC_FOOTBALL_API_KEY;

// --- football-data.org Configuration ---
const API_URL_FD = 'https://api.football-data.org/v4';
const API_KEY_FD = process.env.NEXT_PUBLIC_FOOTBALL_DATA_KEY;

// Mapping from API-Football League IDs to football-data.org Competition Codes
const API_FOOTBALL_TO_FD_CODE: Record<string, string> = {
    '39': 'PL',   // Premier League
    '140': 'PD',  // La Liga
    '135': 'SA',  // Serie A
    '78': 'BL1',  // Bundesliga
    '61': 'FL1',  // Ligue 1
    '2': 'CL',    // Champions League
    '88': 'DED',  // Eredivisie
    '94': 'PPL',  // Primeira Liga
    '40': 'ELC',  // Championship
    '71': 'BSA',  // Brazilian Série A
    '1': 'WC',    // World Cup
    '4': 'EC',    // European Championship
};


// --- Data Transformation Functions ---

// Maps API-Football status to our app's status
const mapApiStatusAF = (apiStatus: string): Match['status'] => {
  const finishedStatuses = ['FT', 'AET', 'PEN'];
  const upcomingStatuses = ['NS', 'TBD'];
  const liveStatuses = ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'SUSP', 'INT'];

  if (finishedStatuses.includes(apiStatus)) return 'finished';
  if (upcomingStatuses.includes(apiStatus)) return 'upcoming';
  if (liveStatuses.includes(apiStatus) || apiStatus === 'LIVE') return 'live';
  
  return 'upcoming';
};

// Transforms the complex API-Football response into our simple Match type.
const transformApiFootballMatches = (fixtures: any[]): Match[] => {
    if (!fixtures) return [];
    return fixtures.map((fixture: any) => ({
        id: String(fixture.fixture.id),
        source: 'API-Football',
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
        status: mapApiStatusAF(fixture.fixture.status.short),
        result: fixture.score.fulltime.home !== null ? {
            homeScore: fixture.score.fulltime.home,
            awayScore: fixture.score.fulltime.away
        } : undefined,
        league: fixture.league.name,
        leagueId: String(fixture.league.id),
        country: fixture.league.country,
        homeTeamForm: 'W-D-L-W-W',
        awayTeamForm: 'D-W-L-W-L',
        headToHead: 'No data',
        historicalData: 'No data',
        keyInjuriesAndSuspensions: [],
    }));
};

// Maps football-data.org status to our app's status
const mapApiStatusFD = (apiStatus: string): Match['status'] => {
    if (apiStatus === 'FINISHED') return 'finished';
    if (apiStatus === 'SCHEDULED' || apiStatus === 'TIMED') return 'upcoming';
    if (apiStatus === 'IN_PLAY' || apiStatus === 'PAUSED') return 'live';
    return 'upcoming';
};

// Transforms football-data.org response into our simple Match type.
const transformFootballDataMatches = (data: any): Match[] => {
    if (!data || !data.matches) return [];
    return data.matches.map((match: any) => ({
        id: String(match.id),
        source: 'football-data.org',
        homeTeam: {
            name: match.homeTeam.name,
            logo: {
                id: String(match.homeTeam.id),
                url: match.homeTeam.crest || `https://ui-avatars.com/api/?name=${encodeURIComponent(match.homeTeam.name)}&background=random`,
                hint: 'football club logo'
            }
        },
        awayTeam: {
            name: match.awayTeam.name,
            logo: {
                id: String(match.awayTeam.id),
                url: match.awayTeam.crest || `https://ui-avatars.com/api/?name=${encodeURIComponent(match.awayTeam.name)}&background=random`,
                hint: 'football club logo'
            }
        },
        date: match.utcDate,
        status: mapApiStatusFD(match.status),
        result: match.score.fullTime.home !== null ? {
            homeScore: match.score.fullTime.home,
            awayScore: match.score.fullTime.away
        } : undefined,
        league: match.competition.name,
        leagueId: String(match.competition.id), // Note: This is a football-data.org ID
        country: match.area.name,
        homeTeamForm: 'W-D-L-W-W',
        awayTeamForm: 'D-W-L-W-L',
        headToHead: 'No data',
        historicalData: 'No data',
        keyInjuriesAndSuspensions: [],
    }));
};


// --- Main Data Fetching Logic ---

// Fetches matches with a multi-source fallback system.
export const getMatches = async (leagueIds: string[] = []): Promise<{ matches: Match[], source: string }> => {
  // 1. Try fetching from API-Football (Primary)
  if (API_KEY_AF && leagueIds.length > 0) {
    try {
      console.log('🔄 Trying to fetch matches from API-Football...');
      const fetchFixtures = async (endpoint: string) => {
          const response = await fetch(`${API_URL_AF}/fixtures?${endpoint}`, {
               headers: { 'x-apisports-key': API_KEY_AF, 'x-rapidapi-host': 'v3.football.api-sports.io' }
          });
          if (!response.ok) throw new Error(`API-Football request failed with status ${response.status}`);
          const data = await response.json();
          const hasErrors = data.errors && (Array.isArray(data.errors) ? data.errors.length > 0 : Object.keys(data.errors).length > 0);
          if (hasErrors) throw new Error(`API-Football returned errors: ${JSON.stringify(data.errors)}`);
          return data.response;
      };
      
      const leaguePromises = leagueIds.flatMap(leagueId => [
          fetchFixtures(`league=${leagueId}&season=2024&last=10`),
          fetchFixtures(`league=${leagueId}&season=2024&next=10`),
      ]);

      const allFixturesArrays = await Promise.all(leaguePromises);
      const allFixtures = allFixturesArrays.flat();

      if (allFixtures.length > 0) {
          const uniqueFixtures = new Map();
          allFixtures.forEach(fixture => {
              if(fixture) uniqueFixtures.set(fixture.fixture.id, fixture);
          });
          const matches = transformApiFootballMatches(Array.from(uniqueFixtures.values()));
          console.log('✅ Success using API-Football');
          return { matches, source: 'API-Football' };
      }
    } catch (error) {
      console.warn('⚠️ API-Football failed:', (error as Error).message);
    }
  }

  // 2. If API-Football fails, try football-data.org (Secondary)
  if (API_KEY_FD) {
    try {
        const fdCodes = leagueIds.map(id => API_FOOTBALL_TO_FD_CODE[id]).filter(Boolean).join(',');
        if (fdCodes) {
            console.log(`🔄 Trying to fetch matches from football-data.org for competitions: ${fdCodes}...`);
            const response = await fetch(`${API_URL_FD}/matches?competitions=${fdCodes}`, {
                headers: { 'X-Auth-Token': API_KEY_FD }
            });
            if (!response.ok) throw new Error(`football-data.org request failed with status ${response.status}`);
            const data = await response.json();
            const matches = transformFootballDataMatches(data);
            if (matches.length > 0) {
                console.log('✅ Success using football-data.org');
                return { matches, source: 'football-data.org' };
            }
        }
    } catch (error) {
        console.warn('⚠️ football-data.org failed:', (error as Error).message);
    }
  }

  // 3. If all live sources fail, use mock data (Tertiary)
  console.warn('⚠️ All live data sources failed, using mock data.');
  const filteredMocks = leagueIds.length > 0 ? mockMatches.filter(m => leagueIds.includes(m.leagueId!)) : mockMatches;
  return { matches: filteredMocks.map(m => ({ ...m, source: 'Mock Data' })), source: 'Mock Data' };
};

// Fetches all current leagues and groups them by country for the filter component.
export const getLeaguesGroupedByCountry = async (): Promise<CountryLeagueData[]> => {
    if (!API_KEY_AF) {
        console.warn("API-Football key not available for leagues, returning mock data.");
        return Promise.resolve(mockLeaguesGroupedByCountry);
    }
    try {
        const response = await fetch(`${API_URL_AF}/leagues?current=true`, {
            headers: { 'x-apisports-key': API_KEY_AF }
        });
        if (!response.ok) throw new Error(`Failed to fetch leagues, status: ${response.status}`);
        const data = await response.json();
        if ((data.errors && Object.keys(data.errors).length > 0 && !Array.isArray(data.errors)) || (Array.isArray(data.errors) && data.errors.length > 0) || data.results === 0) {
            throw new Error(`API error fetching leagues: ${JSON.stringify(data.errors)}`);
        }

        const countryMap = new Map<string, CountryLeagueData>();

        for (const item of data.response) {
            const countryName = item.country.name;
            if (!countryMap.has(countryName)) {
                countryMap.set(countryName, {
                    name: countryName,
                    flag: item.country.flag,
                    leagues: [],
                    matchCount: 0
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
        console.error("Error fetching leagues for filter:", (error as Error).message);
        return mockLeaguesGroupedByCountry; // Fallback to mocks
    }
};


const getTeamSeasonStats = async (teamId: number, leagueId: number, season: number): Promise<TeamSeasonStats | null> => {
    if (!API_KEY_AF) return null;
    try {
        const response = await fetch(`${API_URL_AF}/teams/statistics?team=${teamId}&league=${leagueId}&season=${season}`, {
            headers: { 'x-apisports-key': API_KEY_AF }
        });
        if (!response.ok) throw new Error(`Failed to fetch stats for team ${teamId}`);
        const data = await response.json();
        if (!data.response) return null;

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
        console.error(`Error fetching team stats for team ${teamId}:`, (error as Error).message);
        return null;
    }
}

export const getMatchById = async (id: string): Promise<Match | undefined> => {
  // For now, getMatchById only supports API-Football, as football-data.org doesn't provide
  // the same richness of data for the analysis page. This prevents errors when clicking
  // on a match card that came from the secondary source.
  if (!API_KEY_AF) {
      console.warn("API key not available for getMatchById, falling back to mock data.");
      return mockMatches.find(match => match.id === id);
  }

  try {
      const response = await fetch(`${API_URL_AF}/fixtures?id=${id}`, {
          headers: { 'x-apisports-key': API_KEY_AF }
      });
       if (!response.ok) throw new Error(`Failed to fetch match ${id}`);
        const data = await response.json();
        if ((data.errors && Object.keys(data.errors).length > 0 && !Array.isArray(data.errors)) || (Array.isArray(data.errors) && data.errors.length > 0) || data.results === 0) {
            throw new Error(`API-Football error for match ${id}: ${JSON.stringify(data.errors)}`);
        }

      const transformedMatch = transformApiFootballMatches(data.response)[0];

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
      console.error(`Error fetching match by ID ${id}:`, (error as Error).message);
      return mockMatches.find(match => match.id === id); // Fallback on any exception
  }
};


export const searchFixturesByTeamName = async (teamName: string): Promise<{ matches: Match[], source: string }> => {
    if (!API_KEY_AF) {
        console.warn("API-Football key not available for team search, returning mock data.");
        const lowerCaseSearch = teamName.toLowerCase();
        const filtered = mockMatches.filter(m => 
            m.homeTeam.name.toLowerCase().includes(lowerCaseSearch) ||
            m.awayTeam.name.toLowerCase().includes(lowerCaseSearch)
        );
        return { matches: filtered, source: 'Mock Search' };
    }

    try {
        console.log(`🔄 Searching teams with name: ${teamName} using API-Football...`);
        // Step 1: Search for the team to get its ID
        const teamResponse = await fetch(`${API_URL_AF}/teams?search=${teamName}`, {
            headers: { 'x-apisports-key': API_KEY_AF }
        });
        if (!teamResponse.ok) throw new Error(`API-Football teams search failed with status ${teamResponse.status}`);
        const teamData = await teamResponse.json();

        if (teamData.results === 0) {
             return { matches: [], source: 'API-Football' };
        }

        // Using the first result. For a better UX, one could show a list of teams to the user.
        const teamId = teamData.response[0]?.team?.id;

        if (!teamId) {
             return { matches: [], source: 'API-Football' };
        }
        
        console.log(`✅ Found team ID: ${teamId}. Fetching fixtures...`);
        
        // Step 2: Fetch fixtures for that team for the current season.
        const now = new Date();
        const season = now.getMonth() < 7 ? now.getFullYear() - 1 : now.getFullYear();

        const fixturesResponse = await fetch(`${API_URL_AF}/fixtures?team=${teamId}&season=${season}`, {
            headers: { 'x-apisports-key': API_KEY_AF }
        });

        if (!fixturesResponse.ok) throw new Error(`API-Football fixtures fetch failed with status ${fixturesResponse.status}`);
        const fixturesData = await fixturesResponse.json();

        const matches = transformApiFootballMatches(fixturesData.response);
        console.log(`✅ Success fetching fixtures for team via search.`);
        return { matches, source: 'API-Football' };

    } catch (error) {
        console.warn('⚠️ API-Football search failed:', (error as Error).message);
        const lowerCaseSearch = teamName.toLowerCase();
        const filtered = mockMatches.filter(m => 
            m.homeTeam.name.toLowerCase().includes(lowerCaseSearch) ||
            m.awayTeam.name.toLowerCase().includes(lowerCaseSearch)
        );
        return { matches: filtered, source: 'Mock Search Fallback' };
    }
}
