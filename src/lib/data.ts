import { Match, TeamSeasonStats } from '@/lib/types';
import type { CountryLeagueData } from '@/components/dashboard/country-league-filter';
import { mockLeaguesGroupedByCountry, mockMatches } from './mock-data';
import { addDays, subDays } from 'date-fns';
import { validateFixture } from './fixture-validator';

// --- API Configuration ---
const API_URL_AF = 'https://v3.football.api-sports.io';
const API_KEY_AF = process.env.NEXT_PUBLIC_FOOTBALL_API_KEY;

const API_URL_FD = 'https://api.football-data.org/v4';
const API_KEY_FD = process.env.NEXT_PUBLIC_FOOTBALL_DATA_KEY;

// --- Startup Diagnostics ---
console.log(API_KEY_AF ? "✅ API-Football key loaded successfully." : "❌ API-Football key not found.");
console.log(API_KEY_FD ? "✅ Football-Data.org key loaded successfully." : "❌ Football-Data.org key not found.");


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

// --- Utility Functions ---

const getCurrentSeason = () => {
    const now = new Date();
    // The football season typically runs from August to May.
    // If we are in July or later, the season is the current year. Otherwise it's the previous year.
    // For API-Football, the season parameter is the starting year (e.g., 2023 for the 2023-2024 season).
    return now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
};

// --- Data Transformation Functions ---

const mapApiStatusAF = (apiStatus: string): Match['status'] => {
  const finishedStatuses = ['FT', 'AET', 'PEN'];
  const upcomingStatuses = ['NS', 'TBD', 'PST'];
  const liveStatuses = ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'SUSP', 'INT', 'LIVE'];
  if (finishedStatuses.includes(apiStatus)) return 'finished';
  if (upcomingStatuses.includes(apiStatus)) return 'upcoming';
  if (liveStatuses.includes(apiStatus)) return 'live';
  return 'upcoming';
};

const transformApiFootballMatches = (fixtures: any[]): Match[] => {
    if (!fixtures) return [];

    const validFixtures = fixtures.filter(fixture => {
        const homeTeam = fixture.teams?.home?.name || '';
        const awayTeam = fixture.teams?.away?.name || '';
        const dateStr = fixture.fixture?.date || '';
        return validateFixture(homeTeam, awayTeam, dateStr);
    });

    console.log(`✅ After validation: ${validFixtures.length} of ${fixtures.length} fixtures remain`);

    return validFixtures.map((fixture: any) => ({
        id: String(fixture.fixture.id),
        source: 'API-Football',
        homeTeam: {
            name: fixture.teams.home.name,
            logo: { id: String(fixture.teams.home.id), url: fixture.teams.home.logo, hint: 'football club logo' }
        },
        awayTeam: {
            name: fixture.teams.away.name,
            logo: { id: String(fixture.teams.away.id), url: fixture.teams.away.logo, hint: 'football club logo' }
        },
        date: fixture.fixture.date,
        status: mapApiStatusAF(fixture.fixture.status.short),
        result: fixture.score.fulltime.home !== null ? { homeScore: fixture.score.fulltime.home, awayScore: fixture.score.fulltime.away } : undefined,
        league: fixture.league.name,
        leagueId: String(fixture.league.id),
        country: fixture.league.country,
        homeTeamForm: 'W-D-L-W-W', awayTeamForm: 'D-W-L-W-L', headToHead: 'No data', historicalData: 'No data', keyInjuriesAndSuspensions: [],
    }));
};

const mapApiStatusFD = (apiStatus: string): Match['status'] => {
    if (apiStatus === 'FINISHED') return 'finished';
    if (apiStatus === 'SCHEDULED' || apiStatus === 'TIMED' || apiStatus === 'POSTPONED') return 'upcoming';
    if (apiStatus === 'IN_PLAY' || apiStatus === 'PAUSED') return 'live';
    return 'upcoming';
};

const transformFootballDataMatches = (data: any): Match[] => {
    if (!data || !data.matches) return [];
    return data.matches.map((match: any) => ({
        id: String(match.id),
        source: 'football-data.org',
        homeTeam: {
            name: match.homeTeam.name,
            logo: { id: String(match.homeTeam.id), url: match.homeTeam.crest || `https://ui-avatars.com/api/?name=${encodeURIComponent(match.homeTeam.name)}&background=random`, hint: 'football club logo' }
        },
        awayTeam: {
            name: match.awayTeam.name,
            logo: { id: String(match.awayTeam.id), url: match.awayTeam.crest || `https://ui-avatars.com/api/?name=${encodeURIComponent(match.awayTeam.name)}&background=random`, hint: 'football club logo' }
        },
        date: match.utcDate,
        status: mapApiStatusFD(match.status),
        result: match.score.fullTime.home !== null ? { homeScore: match.score.fullTime.home, awayScore: match.score.fullTime.away } : undefined,
        league: match.competition.name,
        leagueId: String(match.competition.id),
        country: match.area.name,
        homeTeamForm: 'W-D-L-W-W', awayTeamForm: 'D-W-L-W-L', headToHead: 'No data', historicalData: 'No data', keyInjuriesAndSuspensions: [],
    }));
};


// --- Individual Data Source Fetchers ---

async function fetchFromApiFootball(leagueIds: string[]): Promise<Match[]> {
    const season = getCurrentSeason();
    // Fetch a 14-day window: 7 days past, 7 days future
    const fromDate = subDays(new Date(), 7).toISOString().split('T')[0];
    const toDate = addDays(new Date(), 7).toISOString().split('T')[0];

    const fetchFixtures = async (leagueId: string) => {
        const url = `${API_URL_AF}/fixtures?league=${leagueId}&season=${season}&from=${fromDate}&to=${toDate}`;
        console.log('🔵 API-Football Request:', url);
        
        try {
            const response = await fetch(url, { headers: { 'x-apisports-key': API_KEY_AF! }});
            const data = await response.json();

            console.log('🔵 API-Football Response:', { url, status: response.status, results: data.results, errors: data.errors });
            
            if (!response.ok) throw new Error(`API-Football request failed with status ${response.status}`);

            const hasErrors = data.errors && (Array.isArray(data.errors) ? data.errors.length > 0 : Object.keys(data.errors).length > 0);
            if (hasErrors || data.results === 0) {
                console.log('API-Football Fixture Response (empty or error):', { url, status: response.status, results: data.results, errors: data.errors });
                return []; 
            }
            return data.response;
        } catch (error) {
            console.error('🔵 API-Football Fetch failed:', error);
            return [];
        }
    };
    
    const allFixturesArrays = await Promise.all(leagueIds.map(fetchFixtures));
    const allFixtures = allFixturesArrays.flat();

    const uniqueFixtures = new Map();
    allFixtures.forEach(fixture => {
        if(fixture) uniqueFixtures.set(fixture.fixture.id, fixture);
    });
    return transformApiFootballMatches(Array.from(uniqueFixtures.values()));
}

async function fetchFromFootballData(leagueIds: string[]): Promise<Match[]> {
    const fdCodes = leagueIds.map(id => API_FOOTBALL_TO_FD_CODE[id]).filter(Boolean).join(',');
    if (!fdCodes) return [];

    const url = `${API_URL_FD}/matches?competitions=${fdCodes}`;
    console.log('🔴 Football-Data.org Request:', url);
    
    try {
        const response = await fetch(url, { headers: { 'X-Auth-Token': API_KEY_FD! } });
        const data = await response.json();
        console.log('🔴 Football-Data.org Response:', { url, status: response.status, results: data.count, message: data.message });

        if (!response.ok) throw new Error(`football-data.org request failed with status ${response.status}`);
        return transformFootballDataMatches(data);

    } catch (error) {
        console.error('🔴 Football-Data.org Fetch failed:', error);
        return [];
    }
}

async function fetchFromMockData(leagueIds: string[]): Promise<Match[]> {
    console.log('🟡 MockData Request: Filtering for leagues', leagueIds);
    const filteredMocks = leagueIds.length > 0 ? mockMatches.filter(m => leagueIds.includes(m.leagueId!)) : mockMatches;
    console.log(`🟡 MockData Response: Found ${filteredMocks.length} matches.`);
    return Promise.resolve(filteredMocks.map(m => ({ ...m, source: 'Mock Data' })));
}

// --- Main Data Fetching Orchestrator ---

const dataSources = [
    { name: 'API-Football', fetcher: fetchFromApiFootball, isAvailable: !!API_KEY_AF },
    { name: 'football-data.org', fetcher: fetchFromFootballData, isAvailable: !!API_KEY_FD },
    { name: 'Mock Data', fetcher: fetchFromMockData, isAvailable: true }
];

export const getMatches = async (leagueIds: string[] = []): Promise<{ matches: Match[], source: string }> => {
    for (const source of dataSources) {
        if (!source.isAvailable || (source.name !== 'Mock Data' && leagueIds.length === 0)) {
            continue;
        }

        try {
            console.log(`🔄 Trying to fetch matches from ${source.name}...`);
            const matches = await source.fetcher(leagueIds);
            
            if (matches && matches.length > 0) {
                console.log(`✅ Success! Using ${source.name} for matches.`);
                return { matches, source: source.name };
            } else {
                console.log(`- No matches returned from ${source.name}. Trying next source.`);
            }
        } catch (error) {
            console.warn(`⚠️ ${source.name} failed:`, (error as Error).message);
        }
    }

    console.error("All data sources failed. Returning empty array.");
    return { matches: [], source: 'No data available' };
};


// --- Other Data Fetching Functions ---

export const getLeaguesGroupedByCountry = async (): Promise<CountryLeagueData[]> => {
    const season = getCurrentSeason();

    if (!API_KEY_AF) {
        console.warn("API-Football key not available for leagues, returning mock data.");
        return Promise.resolve(mockLeaguesGroupedByCountry);
    }
    try {
        const url = `${API_URL_AF}/leagues?season=${season}&current=true`;
        console.log('🔵 API-Football Request (Leagues):', url);
        const response = await fetch(url, { headers: { 'x-apisports-key': API_KEY_AF } });
        const data = await response.json();
        
        console.log('🔵 API-Football Response (Leagues):', { url, status: response.status, results: data.results, errors: data.errors });
        if (!response.ok) throw new Error(`Failed to fetch leagues, status: ${response.status}`);
        
        const hasErrors = data.errors && (Array.isArray(data.errors) ? data.errors.length > 0 : Object.keys(data.errors).length > 0);
        if (hasErrors || data.results === 0) {
            console.warn('API-Football returned no leagues, falling back to mock data.');
            return mockLeaguesGroupedByCountry;
        }

        const countryMap = new Map<string, CountryLeagueData>();

        for (const item of data.response) {
            const countryName = item.country.name;
            if (!countryMap.has(countryName)) {
                countryMap.set(countryName, {
                    name: countryName,
                    flag: item.country.flag,
                    leagues: [],
                });
            }
            
            const countryData = countryMap.get(countryName)!;
            countryData.leagues.push({
                id: String(item.league.id),
                name: item.league.name,
                logo: item.league.logo,
                type: item.league.type,
            });
        }
        
        const sortedData = Array.from(countryMap.values()).sort((a,b) => a.name.localeCompare(b.name));
        console.log(`✅ Success! Fetched ${sortedData.length} countries for filter panel.`);
        return sortedData;

    } catch (error) {
        console.error("Error fetching leagues for filter, falling back to mocks:", (error as Error).message);
        return mockLeaguesGroupedByCountry;
    }
};

const getTeamSeasonStats = async (teamId: number, leagueId: number): Promise<TeamSeasonStats | null> => {
    if (!API_KEY_AF) return null;
    const season = getCurrentSeason();
    try {
        const response = await fetch(`${API_URL_AF}/teams/statistics?team=${teamId}&league=${leagueId}&season=${season}`, {
            headers: { 'x-apisports-key': API_KEY_AF }
        });
        if (!response.ok) throw new Error(`Failed to fetch stats for team ${teamId}`);
        const data = await response.json();
        if (!data.response || !data.response.fixtures) {
             console.warn(`No stats data available for team ${teamId} in league ${leagueId}`);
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
            form: stats.form || '',
        };

    } catch (error) {
        console.error(`Error fetching team stats for team ${teamId}:`, (error as Error).message);
        return null;
    }
}

export const getMatchById = async (id: string): Promise<Match | undefined> => {
  if (!API_KEY_AF) {
      console.warn("API key not available for getMatchById, falling back to mock data.");
      const mockMatch = mockMatches.find(match => match.id === id);
      if (mockMatch) return {...mockMatch, source: 'Mock Data'};
      return undefined;
  }

  try {
      const url = `${API_URL_AF}/fixtures?id=${id}`;
      console.log('🔵 API-Football Request (Match by ID):', url);
      const response = await fetch(url, { headers: { 'x-apisports-key': API_KEY_AF } });
      const data = await response.json();
      console.log('🔵 API-Football Response (Match by ID):', { url, status: response.status, results: data.results, errors: data.errors });
      
      if (!response.ok) throw new Error(`Failed to fetch match ${id}`);
        const hasErrors = data.errors && (Object.keys(data.errors).length > 0 && !Array.isArray(data.errors)) || (Array.isArray(data.errors) && data.errors.length > 0);
        if (hasErrors || data.results === 0) {
            throw new Error(`API-Football error for match ${id}: ${JSON.stringify(data.errors)}`);
        }

      const transformedMatch = transformApiFootballMatches(data.response)[0];

      if (!transformedMatch || !transformedMatch.leagueId) return transformedMatch;

      const [homeStats, awayStats] = await Promise.all([
          getTeamSeasonStats(parseInt(transformedMatch.homeTeam.logo.id), parseInt(transformedMatch.leagueId)),
          getTeamSeasonStats(parseInt(transformedMatch.awayTeam.logo.id), parseInt(transformedMatch.leagueId))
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
      console.error(`Error fetching match by ID ${id}, falling back to mocks:`, (error as Error).message);
      const mockMatch = mockMatches.find(match => match.id === id);
      if (mockMatch) return {...mockMatch, source: 'Mock Data'};
      return undefined;
  }
};


export const searchFixturesByTeamName = async (teamName: string): Promise<{ matches: Match[], source: string }> => {
    if (!API_KEY_AF) {
        console.warn("API-Football key not available for team search, falling back to mock data.");
        const lowerCaseSearch = teamName.toLowerCase();
        const searchWords = lowerCaseSearch.split(' ').filter(Boolean);
        const filtered = mockMatches.filter(m => {
            const matchText = `${m.homeTeam.name} ${m.awayTeam.name}`.toLowerCase();
            return searchWords.every(word => matchText.includes(word));
        });
        return { matches: filtered.map(m => ({ ...m, source: 'Mock Data' })), source: 'Mock Search' };
    }

    try {
        const season = getCurrentSeason();
        const teamSearchUrl = `${API_URL_AF}/teams?search=${teamName}`;
        console.log('🔵 API-Football Request (Team Search):', teamSearchUrl);
        const teamResponse = await fetch(teamSearchUrl, { headers: { 'x-apisports-key': API_KEY_AF } });
        
        if (!teamResponse.ok) throw new Error(`API-Football teams search failed with status ${teamResponse.status}`);
        const teamData = await teamResponse.json();
        console.log('🔵 API-Football Response (Team Search):', { url: teamSearchUrl, status: teamResponse.status, results: teamData.results });

        if (teamData.results === 0) {
             return { matches: [], source: 'API-Football' };
        }

        const teamId = teamData.response[0]?.team?.id;
        if (!teamId) {
             return { matches: [], source: 'API-Football' };
        }
        
        const fixturesUrl = `${API_URL_AF}/fixtures?team=${teamId}&season=${season}`;
        console.log('🔵 API-Football Request (Fixtures by Team):', fixturesUrl);
        const fixturesResponse = await fetch(fixturesUrl, { headers: { 'x-apisports-key': API_KEY_AF } });

        if (!fixturesResponse.ok) throw new Error(`API-Football fixtures fetch failed with status ${fixturesResponse.status}`);
        const fixturesData = await fixturesResponse.json();
        console.log('🔵 API-Football Response (Fixtures by Team):', { url: fixturesUrl, status: fixturesResponse.status, results: fixturesData.results });
        
        let matches = transformApiFootballMatches(fixturesData.response);
        
        // If the search term contains more than one word, perform a secondary local filter
        // to increase relevance (e.g., search for "Man City" instead of just "Man").
        const searchWords = teamName.toLowerCase().split(' ').filter(word => word.length > 2);
        if (searchWords.length > 1) {
            matches = matches.filter(match => {
                const matchText = `${match.homeTeam.name} ${match.awayTeam.name}`.toLowerCase();
                return searchWords.every(word => matchText.includes(word));
            });
        }

        return { matches, source: 'API-Football' };

    } catch (error) {
        console.warn('⚠️ API-Football search failed, falling back to mock search:', (error as Error).message);
        const lowerCaseSearch = teamName.toLowerCase();
        const searchWords = lowerCaseSearch.split(' ').filter(Boolean);
        const filtered = mockMatches.filter(m => {
            const matchText = `${m.homeTeam.name} ${m.awayTeam.name}`.toLowerCase();
            return searchWords.every(word => matchText.includes(word));
        });
        return { matches: filtered.map(m => ({ ...m, source: 'Mock Data' })), source: 'Mock Search Fallback' };
    }
}
