
"use client";

import { useEffect, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { footballService } from '@/lib/football-service';
import type { Match as ServiceMatch } from '@/lib/football-service';
import type { Match as UIMatch, Team } from '@/lib/types';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { isToday, isTomorrow, parseISO, formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

import MatchCard from '@/components/dashboard/match-card';
import MatchCardSkeleton from '@/components/dashboard/match-card-skeleton';
import { Badge } from '@/components/ui/badge';
import CountryLeagueFilter from '@/components/dashboard/country-league-filter';
import type { CountryLeagueData, LeagueInfo } from '@/components/dashboard/country-league-filter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, X, RefreshCw } from 'lucide-react';
import { useDebounce } from '@/hooks/use-debounce';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';


// Transformation function to bridge the data gap between the service and UI components
const transformMatchData = (serviceMatches: ServiceMatch[]): UIMatch[] => {
    const fallbackLogo = { id: 'placeholder', imageUrl: 'https://placehold.co/40x40', imageHint: 'logo' };
  
    return serviceMatches.map((m, index) => {
        const homeLogoData = PlaceHolderImages.find(p => m.homeTeam.includes(p.description)) || PlaceHolderImages[index % PlaceHolderImages.length] || fallbackLogo;
        const awayLogoData = PlaceHolderImages.find(p => m.awayTeam.includes(p.description)) || PlaceHolderImages[(index + 1) % PlaceHolderImages.length] || fallbackLogo;
      
        const homeTeam: Team = {
            name: m.homeTeam,
            logo: { id: homeLogoData.id, url: homeLogoData.imageUrl, hint: homeLogoData.imageHint }
        };

        const awayTeam: Team = {
            name: m.awayTeam,
            logo: { id: awayLogoData.id, url: awayLogoData.imageUrl, hint: awayLogoData.imageHint }
        };

        let status: 'upcoming' | 'finished' | 'live' = 'upcoming';
        const rawStatus = m.status || '';
        const lowerCaseStatus = rawStatus.toLowerCase().trim().replace(/_/g, ' ');
        const elapsedString = String(m.elapsed || '').toLowerCase().trim();
        
        const finishedKeywords = ['match finished', 'ft', 'full time', 'finished', 'match completed', 'terminé', 'finalizado', 'aet', 'match ended', 'ft-et', 'aet-ft', 'final'];
        const liveKeywords = ['live', 'in play', '1h', '2h', 'ht', 'et', 'bt', 'p', 'susp', 'int', '1st half', '2nd half', 'first half', 'second half', 'in progress', 'playing', 'half time'];

        if (finishedKeywords.some(keyword => lowerCaseStatus.includes(keyword)) || elapsedString === 'ft' || elapsedString === 'full time') {
            status = 'finished';
        } else if (liveKeywords.some(keyword => lowerCaseStatus.includes(keyword)) || (m.elapsed && !isNaN(Number(m.elapsed)) && Number(m.elapsed) > 0)) {
            status = 'live';
        }
        
        const displayElapsed = !isNaN(Number(m.elapsed)) ? Number(m.elapsed) : undefined;
        
        return {
            id: m.id,
            source: m.source,
            homeTeam,
            awayTeam,
            date: m.date,
            status,
            rawStatus,
            elapsed: displayElapsed,
            result: (m.homeScore !== undefined && m.awayScore !== undefined) ? { homeScore: m.homeScore, awayScore: m.awayScore } : undefined,
            league: m.league,
            leagueId: m.leagueId,
        };
  });
};

const groupMatchesByDate = (matches: UIMatch[]) => {
  const groups: { [key: string]: UIMatch[] } = {
    Live: [],
    Today: [],
    Tomorrow: [],
    Later: [],
  };

  matches.forEach(match => {
    if (match.status === 'live') {
      groups.Live.push(match);
      return;
    }
    const matchDate = parseISO(match.date);
    if (isToday(matchDate)) {
      groups.Today.push(match);
    } else if (isTomorrow(matchDate)) {
      groups.Tomorrow.push(match);
    } else {
      groups.Later.push(match);
    }
  });

  return groups;
}

export default function Dashboard() {
  const [matches, setMatches] = useState<UIMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState('');
  const [filterData, setFilterData] = useState<CountryLeagueData[]>([]);
  const [loadingFilters, setLoadingFilters] = useState(true);
  const [selectedLeagues, setSelectedLeagues] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  const [autoRefresh, setAutoRefresh] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  
  const GENERAL_REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes
  const LIVE_REFRESH_INTERVAL = 30 * 1000; // 30 seconds

  const loadData = useCallback(async (isInitialLoad = false) => {
    if(isInitialLoad) {
        setLoading(true);
        setLoadingFilters(true);
    }
    
    try {
      const matchesData = await footballService.getMatches({});
      const transformedMatches = transformMatchData(matchesData);
      setMatches(transformedMatches);

      if (transformedMatches.length > 0) {
        setDataSource(transformedMatches[0].source);
      }
    } catch (error) {
      console.error("Could not fetch match data", error);
    } finally {
      if(isInitialLoad) setLoading(false);
      setLastUpdated(new Date());
    }

    if(isInitialLoad) {
        try {
        const countries = ['England', 'Spain', 'Germany', 'Italy', 'France'];
        const leaguesByCountry: CountryLeagueData[] = [];

        for (const country of countries) {
            const leagues = await footballService.getLeaguesByCountry(country);
            if (leagues.length > 0) {
            leaguesByCountry.push({
                name: country,
                flag: leagues[0].flag || null,
                leagues: leagues.map(l => ({
                id: l.id,
                name: l.name,
                logo: l.logo || '',
                type: l.type || 'League'
                })),
            });
            }
        }
        setFilterData(leaguesByCountry);
        } catch (error) {
        console.error("Could not fetch league data", error);
        } finally {
        setLoadingFilters(false);
        }
    }
  }, []);

  // Live polling effect
  useEffect(() => {
    const fetchLiveScores = async () => {
        const liveMatchesData = await footballService.getLiveMatches();
        if (liveMatchesData.length > 0) {
            const transformedLiveMatches = transformMatchData(liveMatchesData);
            setMatches(prevMatches => {
                const updatedMatches = [...prevMatches];
                transformedLiveMatches.forEach(liveMatch => {
                    const existingMatchIndex = updatedMatches.findIndex(m => m.id === liveMatch.id);
                    if (existingMatchIndex !== -1) {
                        updatedMatches[existingMatchIndex] = liveMatch;
                    } else {
                        updatedMatches.unshift(liveMatch);
                    }
                });
                return updatedMatches;
            });
             setLastUpdated(new Date());
        }
    };
    
    const liveIntervalId = setInterval(fetchLiveScores, LIVE_REFRESH_INTERVAL);
    return () => clearInterval(liveIntervalId);
  }, []);


  // Load saved preference and initial data
  useEffect(() => {
    const savedPreference = localStorage.getItem('autoRefreshEnabled');
    if (savedPreference) {
        setAutoRefresh(savedPreference === 'true');
    }
    loadData(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadData]);

  // Setup interval for general auto-refresh
  useEffect(() => {
    if (autoRefresh) {
        const intervalId = setInterval(() => loadData(false), GENERAL_REFRESH_INTERVAL);
        return () => clearInterval(intervalId);
    }
  }, [autoRefresh, loadData]);

  // Debugging log for Step 2
  useEffect(() => {
      if (matches.length > 0) {
        console.log('🔥 ALL MATCHES RAW DATA:', matches);
        
        const ohigginsMatch = matches.find(m => 
          m.homeTeam?.name?.includes('O\'Higgins') || m.awayTeam?.name?.includes('Tolima')
        );
        
        if (ohigginsMatch) {
          console.log('🔥 PROBLEM MATCH:', {
            id: ohigginsMatch.id,
            home: ohigginsMatch.homeTeam.name,
            away: ohigginsMatch.awayTeam.name,
            status: ohigginsMatch.status, // Mapped
            rawStatus: ohigginsMatch.rawStatus, // Raw
            source: ohigginsMatch.source,
            fullObject: ohigginsMatch
          });
        } else {
          console.log('🔥 O\'Higgins match not found in current data');
        }
      }
  }, [matches]);


  const handleAutoRefreshChange = (checked: boolean) => {
    setAutoRefresh(checked);
    localStorage.setItem('autoRefreshEnabled', String(checked));
  };
  
  const displayedMatches = useMemo(() => {
    return matches.filter(match => {
      const searchFilter = debouncedSearchQuery 
        ? match.homeTeam.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) || 
          match.awayTeam.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) 
        : true;
      
      const leagueFilter = selectedLeagues.length > 0 
        ? selectedLeagues.includes(match.leagueId || '')
        : true;

      return searchFilter && leagueFilter;
    });
  }, [matches, debouncedSearchQuery, selectedLeagues]);

  const upcomingMatches = useMemo(() => displayedMatches.filter(m => m.status === 'upcoming' || m.status === 'live'), [displayedMatches]);
  const finishedMatches = useMemo(() => displayedMatches.filter(m => m.status === 'finished'), [displayedMatches]);
  const groupedUpcomingMatches = useMemo(() => groupMatchesByDate(upcomingMatches), [upcomingMatches]);


  const activeLeagueFilters = useMemo(() => {
    if (selectedLeagues.length === 0) return [];
    
    const allLeagues: LeagueInfo[] = filterData.flatMap(country => country.leagues);
    return selectedLeagues
      .map(id => allLeagues.find(l => l.id === id))
      .filter((l): l is LeagueInfo => l !== undefined);

  }, [selectedLeagues, filterData]);


  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-2">
            <h1 className="text-3xl font-headline font-bold">Matches</h1>
            <Button variant="ghost" size="icon" onClick={() => loadData(true)} disabled={loading} aria-label="Refresh matches">
                <RefreshCw className={cn("h-5 w-5", loading && "animate-spin")} />
            </Button>
        </div>
        <div className="flex items-center gap-4">
            <div className="flex items-center space-x-2">
                <Switch id="auto-refresh" checked={autoRefresh} onCheckedChange={handleAutoRefreshChange} />
                <Label htmlFor="auto-refresh" className="text-sm text-muted-foreground">Auto-Refresh</Label>
            </div>
            {dataSource && (
                <Badge variant={
                    dataSource === 'espn' ? 'default' : dataSource === 'api-football' ? 'secondary' : 'outline'
                }>
                📡 Data Source: {dataSource.toUpperCase()}
                </Badge>
            )}
             <Button 
                variant="destructive"
                size="sm"
                onClick={() => {
                    console.log('🔄 DEBUG: Force Refresh triggered');
                    loadData(true);
                }}
                >
                🚨 Force Refresh
            </Button>
        </div>
      </div>
      {lastUpdated && (
        <div className="text-xs text-muted-foreground mb-4">
            Last updated: {formatDistanceToNow(lastUpdated, { addSuffix: true })}
        </div>
      )}


      <div className="grid lg:grid-cols-[300px_1fr] gap-8 items-start">
        <aside className="hidden lg:block sticky top-20">
           {loadingFilters ? (
            <Card>
              <CardHeader><CardTitle>Filter by League</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                 {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </CardContent>
            </Card>
           ) : (
             <CountryLeagueFilter 
                data={filterData} 
                selectedLeagues={selectedLeagues} 
                onSelectedLeaguesChange={setSelectedLeagues}
             />
           )}
        </aside>

        <main className="space-y-6">
          <div className="lg:hidden">
             <CountryLeagueFilter 
                data={filterData} 
                selectedLeagues={selectedLeagues} 
                onSelectedLeaguesChange={setSelectedLeagues}
             />
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input 
              placeholder="Search for a team..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {activeLeagueFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-semibold">Active Filters:</h4>
              {activeLeagueFilters.map(league => (
                <Badge key={league.id} variant="secondary" className="gap-2">
                  {league.name}
                  <button onClick={() => setSelectedLeagues(prev => prev.filter(id => id !== league.id))}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              <Button variant="ghost" size="sm" className="text-xs" onClick={() => setSelectedLeagues([])}>Clear All</Button>
            </div>
          )}

          <Tabs defaultValue="upcoming">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="upcoming">
                Upcoming <Badge variant="secondary" className="ml-2">{upcomingMatches.length}</Badge>
              </TabsTrigger>
              <TabsTrigger value="finished">
                Finished <Badge variant="secondary" className="ml-2">{finishedMatches.length}</Badge>
              </TabsTrigger>
            </TabsList>
            <TabsContent value="upcoming">
              {loading ? (
                 <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 mt-4">
                  {[...Array(6)].map((_, i) => <MatchCardSkeleton key={i} />)}
                </div>
              ) : (
                <div className="space-y-6 mt-4">
                  {Object.entries(groupedUpcomingMatches).map(([groupTitle, groupMatches]) => (
                    groupMatches.length > 0 && (
                      <div key={groupTitle}>
                        <h2 className="text-xl font-headline font-semibold mb-4 flex items-center gap-2">
                          {groupTitle === 'Live' && <span className="relative flex h-3 w-3"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span></span>}
                          {groupTitle}
                        </h2>
                        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                          {groupMatches.map(match => <MatchCard key={match.id} match={match} />)}
                        </div>
                      </div>
                    )
                  ))}
                  {!loading && upcomingMatches.length === 0 && (
                     <div className="text-center text-muted-foreground py-16">
                      <p>No upcoming matches found for the selected criteria.</p>
                     </div>
                  )}
                </div>
              )}
            </TabsContent>
            <TabsContent value="finished">
                {loading ? (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 mt-4">
                      {[...Array(3)].map((_, i) => <MatchCardSkeleton key={i} />)}
                    </div>
                ) : (
                  finishedMatches.length > 0 ? (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 mt-4">
                      {finishedMatches.map(match => <MatchCard key={match.id} match={match} />)}
                    </div>
                  ) : (
                    <div className="text-center text-muted-foreground py-16">
                      <p>No finished matches found for the selected criteria.</p>
                    </div>
                  )
                )}
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </div>
  );
}
