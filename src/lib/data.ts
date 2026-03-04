import { Match } from '@/lib/types';
import type { CountryLeagueData, LeagueInfo } from '@/components/dashboard/country-league-filter';

// --- API Configuration ---
const ESPN_CORE_BASE_URL = 'https://sports.core.api.espn.com/v3/sports/soccer';

// Hardcoded map to group leagues by country, as ESPN API doesn't provide this directly
const LEAGUE_COUNTRY_MAP: Record<string, { country: string, flag: string | null }> = {
    'eng.1': { country: 'England', flag: 'https://a.espncdn.com/i/teamlogos/countries/500/eng.png' },
    'eng.2': { country: 'England', flag: 'https://a.espncdn.com/i/teamlogos/countries/500/eng.png' },
    'eng.3': { country: 'England', flag: 'https://a.espncdn.com/i/teamlogos/countries/500/eng.png' },
    'eng.4': { country: 'England', flag: 'https://a.espncdn.com/i/teamlogos/countries/500/eng.png' },
    'eng.fa': { country: 'England', flag: 'https://a.espncdn.com/i/teamlogos/countries/500/eng.png' },
    'eng.league_cup': { country: 'England', flag: 'https://a.espncdn.com/i/teamlogos/countries/500/eng.png' },
    'esp.1': { country: 'Spain', flag: 'https://a.espncdn.com/i/teamlogos/countries/500/esp.png' },
    'ger.1': { country: 'Germany', flag: 'https://a.espncdn.com/i/teamlogos/countries/500/ger.png' },
    'ita.1': { country: 'Italy', flag: 'https://a.espncdn.com/i/teamlogos/countries/500/ita.png' },
    'fra.1': { country: 'France', flag: 'https://a.espncdn.com/i/teamlogos/countries/500/fra.png' },
    'uefa.champions': { country: 'International', flag: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png' },
    'uefa.europa': { country: 'International', flag: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png' },
};


// --- Data Transformation ---

const mapEspnStatus = (status: string): Match['status'] => {
    const finishedStatuses = ['STATUS_FINAL'];
    const upcomingStatuses = ['STATUS_SCHEDULED', 'STATUS_POSTPONED'];
    const liveStatuses = ['STATUS_IN_PROGRESS', 'STATUS_HALFTIME'];
    if (finishedStatuses.includes(status)) return 'finished';
    if (upcomingStatuses.includes(status)) return 'upcoming';
    if (liveStatuses.includes(status)) return 'live';
    return 'upcoming';
};


const transformEspnEvent = async (eventRef: { $ref: string }, leagueName: string): Promise<Match | null> => {
    try {
        const eventRes = await fetch(eventRef.$ref);
        if (!eventRes.ok) return null;
        const event = await eventRes.json();

        const competition = event.competitions[0];
        const competitors = competition.competitors;
        const homeComp = competitors.find((c: any) => c.homeAway === 'home');
        const awayComp = competitors.find((c: any) => c.homeAway === 'away');

        if (!homeComp || !awayComp) return null;
        
        const homeScore = parseInt(homeComp.score?.value ?? '0');
        const awayScore = parseInt(awayComp.score?.value ?? '0');

        return {
            id: event.id,
            source: 'ESPN',
            homeTeam: {
                name: homeComp.team.displayName,
                logo: { id: homeComp.team.id, url: homeComp.team.logos?.[0]?.href || '', hint: 'team logo' }
            },
            awayTeam: {
                name: awayComp.team.displayName,
                logo: { id: awayComp.team.id, url: awayComp.team.logos?.[0]?.href || '', hint: 'team logo' }
            },
            date: event.date,
            status: mapEspnStatus(competition.status.type.name),
            result: mapEspnStatus(competition.status.type.name) === 'finished' ? { homeScore, awayScore } : undefined,
            league: leagueName,
            leagueId: event.leagues[0]?.id || '',
            country: LEAGUE_COUNTRY_MAP[event.leagues[0]?.slug]?.country || 'Unknown',
        };
    } catch (error) {
        console.error("Failed to transform ESPN event:", error);
        return null;
    }
}


// --- Main Data Fetching Functions ---

export const getLeaguesGroupedByCountry = async (): Promise<CountryLeagueData[]> => {
    try {
        const res = await fetch(`${ESPN_CORE_BASE_URL}/leagues`);
        if (!res.ok) throw new Error(`Failed to fetch leagues, status: ${res.status}`);
        const data = await res.json();

        const countryMap = new Map<string, CountryLeagueData>();

        for (const league of data.items) {
            const countryInfo = LEAGUE_COUNTRY_MAP[league.slug];
            if (countryInfo) {
                if (!countryMap.has(countryInfo.country)) {
                    countryMap.set(countryInfo.country, {
                        name: countryInfo.country,
                        flag: countryInfo.flag,
                        leagues: [],
                    });
                }
                const countryData = countryMap.get(countryInfo.country)!;
                countryData.leagues.push({
                    id: league.slug,
                    name: league.name,
                    logo: league.logos[0]?.href,
                    type: 'League', // ESPN API doesn't provide this, so we hardcode
                });
            }
        }
        return Array.from(countryMap.values()).sort((a,b) => a.name.localeCompare(b.name));
    } catch (error) {
        console.error("Error fetching leagues from ESPN:", error);
        return [];
    }
};

export const getMatches = async (leagueSlugs: string[]): Promise<{ matches: Match[], source: string }> => {
    try {
        const matchPromises = leagueSlugs.flatMap(slug => {
            const leagueUrl = `${ESPN_CORE_BASE_URL}/leagues/${slug}`;
            return [
                fetch(`${leagueUrl}/events?limit=30`).then(res => res.json()), // upcoming
            ];
        });

        const results = await Promise.all(matchPromises);
        
        let allEvents: any[] = [];
        let leagueNameMap: Record<string, string> = {};

        results.forEach(result => {
             if(result.items) {
                 allEvents.push(...result.items);
                 // Assuming all items in a response are from the same league
                 if (result.items.length > 0) {
                    // This is a bit of a hack as the event itself doesn't contain the league name
                    // A better approach would be to fetch league names separately and map them.
                    // For now, we make an assumption.
                 }
             }
        });
         
        // A more robust way to get league names
        const leagueDetailsPromises = leagueSlugs.map(slug => fetch(`${ESPN_CORE_BASE_URL}/leagues/${slug}`).then(res => res.json()));
        const leagueDetails = await Promise.all(leagueDetailsPromises);
        leagueDetails.forEach(league => leagueNameMap[league.id] = league.name);
        
        const transformedMatchPromises = allEvents.map(eventRef => {
            const eventLeagueId = eventRef.$ref.split('/leagues/')[1]?.split('/events/')[0];
            const leagueName = leagueNameMap[eventLeagueId] || 'Unknown League';
            return transformEspnEvent(eventRef, leagueName);
        });

        const matches = (await Promise.all(transformedMatchPromises)).filter((m): m is Match => m !== null);
        
        return { matches, source: 'ESPN' };
    } catch (error) {
        console.error("Error fetching matches from ESPN:", error);
        return { matches: [], source: 'ESPN' };
    }
};

export const getMatchById = async (id: string): Promise<Match | undefined> => {
  try {
      // The ESPN Core API doesn't have a direct /events/{id} endpoint.
      // We must construct the full URL. We assume the ID is the full $ref URL passed from the client.
      // This is a simplification. A real app might need to search for the event.
      // If the `id` is just the numerical ID, we can't do much.
      // Let's assume the client passes the $ref URL as the ID.
      let eventUrl = id;
      if (!id.startsWith('http')) {
        // This is a fallback guess, it will likely fail.
        console.warn("getMatchById was called with a non-URL ID. This might not work with the ESPN API.");
        // We can't know the league, so we can't construct the URL.
        return undefined;
      }

      const eventRes = await fetch(eventUrl);
      if (!eventRes.ok) throw new Error("Failed to fetch event details");
      const eventData = await eventRes.json();
      
      const leagueRes = await fetch(eventData.leagues[0].$ref);
      const leagueData = await leagueRes.json();
      
      const match = await transformEspnEvent({ $ref: eventUrl }, leagueData.name);

      return match || undefined;

  } catch (error) {
      console.error(`Error fetching match by ID ${id} from ESPN:`, (error as Error).message);
      return undefined;
  }
};


export const searchFixturesByTeamName = async (teamName: string): Promise<{ matches: Match[], source: string }> => {
    // This is a client-side search now, so this function is deprecated.
    // Kept here to avoid breaking imports, but it does nothing.
    return { matches: [], source: 'ESPN' };
}
