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
  elapsed?: number;
  league: string;
  leagueId?: string;
  competition?: string;
  source: 'espn' | 'football-data' | 'api-football' | 'thesportsdb';
}

export interface League {
  id: string;
  name: string;
  country: string;
  logo?: string;
  flag?: string;
  type?: string;
  source: string;
}

class FootballService {
  private async fetchFromAPI(endpoint: string, api: 'espn' | 'football-data' | 'api-football' | 'thesportsdb') {
    const baseUrl = {
      'espn': '/api/espn',
      'football-data': '/api/football-data',
      'api-football': '/api/api-football',
      'thesportsdb': '/api/thesportsdb'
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
    
    try {
      const data = await this.fetchFromAPI(
        `leagues?country=${encodeURIComponent(country)}&season=2025`,
        'api-football'
      );
      
      if (data.results > 0) {
        results.push(...data.response.map((item: any) => ({
          id: item.league.id.toString(),
          name: item.league.name,
          country: item.country.name,
          logo: item.league.logo,
          flag: item.country.flag,
          type: item.league.type,
          source: 'api-football'
        })));
      }
    } catch (e) {
      console.log('API-Football league fetch failed, trying football-data.org', e);
    }
    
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
      leagues = ['39', '140', '78', '135', '61'],
    } = options;

    const today = new Date();
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const dateFrom = today.toISOString().split('T')[0];
    const dateTo = nextWeek.toISOString().split('T')[0];


    try {
      const fdMatches = await this.getFootballDataMatches(dateFrom, dateTo);
      if (fdMatches.length > 0) {
        console.log(`✅ Using football-data.org, found ${fdMatches.length} matches.`);
        return fdMatches;
      }
    } catch (e) {
      console.error(' football-data.org failed:', e);
    }
    
    try {
      const apiFootballMatches = await this.getAPIFootballMatches(leagues, dateFrom, dateTo);
      if (apiFootballMatches.length > 0) {
        console.log(`✅ Using API-Football as fallback, found ${apiFootballMatches.length} matches.`);
        return apiFootballMatches;
      }
    } catch (e) {
      console.error('API-Football failed:', e);
    }
    
    try {
      const espnMatches = await this.getESPNMatches(dateFrom, dateTo);
       if (espnMatches.length > 0) {
        console.log(`✅ Using ESPN as fallback, found ${espnMatches.length} matches.`);
        return espnMatches;
      }
    } catch (e) {
       console.error('ESPN failed:', e);
    }

    console.warn('All API sources failed to return matches.');
    return [];
  }

  async getLiveMatches(): Promise<Match[]> {
    try {
      // Using TheSportsDB v2 for live scores
      const data = await this.fetchFromAPI('v2/json/livescore.php?s=Soccer', 'thesportsdb');
      
      if (data && data.events) {
        return data.events.map((e: any) => {
            let status = e.strStatus;
            let elapsed = parseInt(e.strProgress, 10);
            if (!isNaN(elapsed)) {
                status = "In Play";
            } else if (status === 'Not Started') {
                status = 'Upcoming';
            }
            
            return {
                id: e.idEvent,
                homeTeam: e.strHomeTeam,
                awayTeam: e.strAwayTeam,
                homeScore: parseInt(e.intHomeScore, 10),
                awayScore: parseInt(e.intAwayScore, 10),
                date: `${e.dateEvent}T${e.strTime}`,
                time: e.strTime,
                status: status,
                elapsed: elapsed,
                league: e.strLeague,
                leagueId: e.idLeague,
                source: 'thesportsdb'
            }
        });
      }
      return [];
    } catch (error) {
      console.error('Error fetching live matches from TheSportsDB:', error);
      return [];
    }
  }

  public async getMatchById(matchId: string): Promise<Match | null> {
    try {
      const data = await this.fetchFromAPI(`matches/${matchId}`, 'football-data');
      if (data && !data.error) {
        const m = data;
        return {
          id: m.id.toString(),
          homeTeam: m.homeTeam.name,
          awayTeam: m.awayTeam.name,
          homeScore: m.score?.fullTime?.home,
          awayScore: m.score?.fullTime?.away,
          date: m.utcDate,
          time: new Date(m.utcDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: m.status,
          league: m.competition.name,
          competition: m.competition.code,
          leagueId: m.competition.code,
          source: 'football-data'
        };
      }
    } catch (e) {
      console.log(`football-data.org failed to get match by ID ${matchId}`, e);
    }
    
    try {
      const data = await this.fetchFromAPI(`fixtures?id=${matchId}`, 'api-football');
      if (data && data.results > 0) {
        const f = data.response[0];
        return {
          id: f.fixture.id.toString(),
          homeTeam: f.teams.home.name,
          awayTeam: f.teams.away.name,
          homeScore: f.goals.home,
          awayScore: f.goals.away,
          date: f.fixture.date,
          time: new Date(f.fixture.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: f.fixture.status.long,
          elapsed: f.fixture.status.elapsed,
          league: f.league.name,
          leagueId: f.league.id.toString(),
          source: 'api-football'
        };
      }
    } catch (e) {
      console.log(`API-Football failed to get match by ID ${matchId}`, e);
    }

    console.error(`Could not find match with ID ${matchId} from any source.`);
    return null;
  }

  public async getESPNMatches(from: string, to: string): Promise<Match[]> {
    const leagues = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'];
    const allMatches: Match[] = [];
    
    for (const league of leagues) {
        try {
            const data = await this.fetchFromAPI(`sports/football/${league}/events`, 'espn');
            if (data?.items) {
                for (const eventRef of data.items) {
                    const url = new URL(eventRef.$ref);
                    const eventPath = url.pathname.replace('/v3/', '');
                    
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
                        date: new Date(eventData.date).toISOString(),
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
            date: f.fixture.date,
            time: new Date(f.fixture.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: f.fixture.status.long,
            elapsed: f.fixture.status.elapsed,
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
    
    if (!data.matches) return [];

    return (data.matches || []).map((m: any) => ({
      id: m.id.toString(),
      homeTeam: m.homeTeam.name,
      awayTeam: m.awayTeam.name,
      homeScore: m.score?.fullTime?.home,
      awayScore: m.score?.fullTime?.away,
      date: m.utcDate,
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
