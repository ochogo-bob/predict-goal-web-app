// lib/football-service.ts

export interface Match {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeScore?: number;
  awayScore?: number;
  date: string;
  time: string;
  status: string;
  league: string;
  leagueId?: string;
  competition?: string;
  source: 'espn' | 'football-data' | 'api-football';
}

export interface League {
  id: string;
  name: string;
  country: string;
  logo?: string;
  source: string;
}

class FootballService {
  private async fetchFromAPI(endpoint: string, api: 'espn' | 'football-data' | 'api-football') {
    const baseUrl = {
      'espn': '/api/espn',
      'football-data': '/api/football-data',
      'api-football': '/api/api-football'
    }[api];
    
    console.log(`Fetching from ${api}: ${baseUrl}/${endpoint}`);
    const response = await fetch(`${baseUrl}/${endpoint}`);
    if (!response.ok) {
        const errorBody = await response.text();
        console.error(`Failed to fetch from ${api}. Status: ${response.status}`, errorBody);
        throw new Error(`API call to ${api} failed with status ${response.status}`);
    }
    return response.json();
  }

  // LEAGUES
  async getLeaguesByCountry(country: string): Promise<League[]> {
    const results: League[] = [];
    
    // Try API-Football first (most comprehensive)
    try {
      const data = await this.fetchFromAPI(
        `leagues?country=${encodeURIComponent(country)}&season=2025&current=true`,
        'api-football'
      );
      
      if (data.results > 0) {
        results.push(...data.response.map((item: any) => ({
          id: item.league.id.toString(),
          name: item.league.name,
          country: item.country.name,
          logo: item.league.logo,
          source: 'api-football'
        })));
      }
    } catch (e) {
      console.log('API-Football league fetch failed, trying football-data.org');
    }
    
    // Fallback to football-data.org for major leagues
    if (results.length === 0) {
      const leagueCodes = ['PL', 'SA', 'PD', 'BL1', 'FL1', 'DED'];
      const leagueNames: Record<string, string> = {
        'PL': 'Premier League', 'SA': 'Serie A', 'PD': 'La Liga',
        'BL1': 'Bundesliga', 'FL1': 'Ligue 1', 'DED': 'Eredivisie'
      };
      
      results.push(...leagueCodes.map(code => ({
        id: code,
        name: leagueNames[code as keyof typeof leagueNames],
        country,
        source: 'football-data'
      })));
    }
    
    return results;
  }

  // FIXTURES
  async getMatches(options: {
    leagues?: string[],
    dateFrom?: string,
    dateTo?: string,
    status?: string
  }): Promise<Match[]> {
    const {
      leagues = ['39', 'PL', 'eng.1'], // Default to Premier League across all APIs
    } = options;
    
    const dateFrom = options.dateFrom || new Date().toISOString().split('T')[0];
    const dateTo = options.dateTo || new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0];

    const matches: Match[] = [];
    
    // Try football-data.org first
    try {
        const fdMatches = await this.getFootballDataMatches(dateFrom, dateTo);
        if (fdMatches.length > 0) {
            matches.push(...fdMatches);
            console.log(`Successfully fetched ${fdMatches.length} matches from football-data.org.`);
            return matches;
        }
    } catch (e) {
        console.log('football-data.org failed, trying other sources');
    }
    
    // If football-data.org returns nothing, try API-Football
    if (matches.length === 0) {
      try {
        const apiFootballMatches = await this.getAPIFootballMatches(leagues, dateFrom, dateTo);
        if (apiFootballMatches.length > 0) {
            matches.push(...apiFootballMatches);
            console.log(`Successfully fetched ${apiFootballMatches.length} matches from API-Football.`);
            return matches;
        }
      } catch (e) {
        console.log('API-Football failed');
      }
    }
    
    // Last resort: ESPN
    if (matches.length === 0) {
      try {
        const espnMatches = await this.getESPNMatches(dateFrom, dateTo);
        if (espnMatches.length > 0) {
            matches.push(...espnMatches);
            console.log(`Successfully fetched ${espnMatches.length} matches from ESPN.`);
            return matches;
        }
      } catch (e) {
        console.log('All APIs failed');
      }
    }
    
    return matches;
  }

  public async getESPNMatches(from: string, to: string): Promise<Match[]> {
    const leagues = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'];
    const allMatches: Match[] = [];
    
    for (const league of leagues) {
        try {
            const data = await this.fetchFromAPI(`${league}/events`, 'espn');
            if (data?.items) {
                for (const eventRef of data.items) {
                    const url = new URL(eventRef.$ref);
                    const eventPath = url.pathname.replace('/v3/sports/football/', '');
                    
                    const eventData = await this.fetchFromAPI(eventPath, 'espn');
                    if (!eventData || !eventData.competitions) continue;

                    const comp = eventData.competitions[0];
                    if (!comp) continue;

                    const homeTeam = comp.competitors.find((c: any) => c.homeAway === 'home');
                    const awayTeam = comp.competitors.find((c: any) => c.homeAway === 'away');
                    if (!homeTeam || !awayTeam) continue;

                    allMatches.push({
                        id: eventData.id,
                        homeTeam: homeTeam.team.displayName,
                        awayTeam: awayTeam.team.displayName,
                        homeScore: homeTeam.score?.value,
                        awayScore: awayTeam.score?.value,
                        date: new Date(eventData.date).toLocaleDateString(),
                        time: new Date(eventData.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        status: comp.status.type.description,
                        league: eventData.league?.name || this.getLeagueName(league),
                        leagueId: league,
                        source: 'espn'
                    });
                }
            }
        } catch (error) {
            console.error(`Failed to fetch matches for league ${league} from ESPN:`, error);
        }
    }
    return allMatches;
}

  public async getAPIFootballMatches(leagueIds: string[], from: string, to: string): Promise<Match[]> {
    const allMatches: Match[] = [];
    
    for (const leagueId of leagueIds) {
      // Only use numeric league IDs for API-Football
      if (!isNaN(Number(leagueId))) {
        const data = await this.fetchFromAPI(
          `fixtures?league=${leagueId}&from=${from}&to=${to}`,
          'api-football'
        );
        
        if (data.results > 0) {
          allMatches.push(...data.response.map((f: any) => ({
            id: f.fixture.id.toString(),
            homeTeam: f.teams.home.name,
            awayTeam: f.teams.away.name,
            homeScore: f.goals.home,
            awayScore: f.goals.away,
            date: new Date(f.fixture.date).toLocaleDateString(),
            time: new Date(f.fixture.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: f.fixture.status.long,
            league: f.league.name,
            leagueId: f.league.id.toString(),
            source: 'api-football'
          })));
        }
      }
    }
    
    return allMatches;
  }

  public async getFootballDataMatches(from: string, to: string): Promise<Match[]> {
    const data = await this.fetchFromAPI(
      `matches?dateFrom=${from}&dateTo=${to}`,
      'football-data'
    );
    
    return (data.matches || []).map((m: any) => ({
      id: m.id.toString(),
      homeTeam: m.homeTeam.name,
      awayTeam: m.awayTeam.name,
      homeScore: m.score?.fullTime?.home,
      awayScore: m.score?.fullTime?.away,
      date: new Date(m.utcDate).toLocaleDateString(),
      time: new Date(m.utcDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: m.status,
      league: m.competition.name,
      competition: m.competition.code,
      leagueId: m.competition.code,
      source: 'football-data'
    }));
  }

  // PREDICTIONS (API-Football specific)
  async getPredictions(fixtureId: number) {
    const data = await this.fetchFromAPI(`predictions?fixture=${fixtureId}`, 'api-football');
    return data.response?.[0];
  }

  // STANDINGS
  async getStandings(competitionCode: string) {
    const data = await this.fetchFromAPI(`competitions/${competitionCode}/standings`, 'football-data');
    return data;
  }

  // TEAM INFORMATION
  async getTeamInfo(teamId: number) {
    const data = await this.fetchFromAPI(`teams/${teamId}`, 'football-data');
    return data;
  }

  private getLeagueName(code: string): string {
    const names: Record<string, string> = {
      'eng.1': 'Premier League',
      'esp.1': 'La Liga',
      'ita.1': 'Serie A',
      'ger.1': 'Bundesliga',
      'fra.1': 'Ligue 1'
    };
    return names[code] || code;
  }
}

export const footballService = new FootballService();
