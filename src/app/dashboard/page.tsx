'use client'

import { useState, useEffect, useMemo, useRef } from 'react';
import MatchCard from '@/components/dashboard/match-card';
import { getMatches, getLeaguesGroupedByCountry, searchFixturesByTeamName } from '@/lib/data';
import { Match } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MatchCardSkeleton from '@/components/dashboard/match-card-skeleton';
import { Input } from '@/components/ui/input';
import { BarChart, Search } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { isToday, isTomorrow, isWithinInterval, addHours, addDays } from 'date-fns';
import CountryLeagueFilter from '@/components/dashboard/country-league-filter';
import type { CountryLeagueData } from '@/components/dashboard/country-league-filter';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

function NoMatchesFound({ hasActiveFilters }: { hasActiveFilters: boolean }) {
    return (
        <div className="text-center py-16 text-muted-foreground">
            <Search className="mx-auto h-12 w-12" />
            <h3 className="mt-4 text-lg font-semibold">No Matches Found</h3>
            <p className="mt-2 text-sm">
                {hasActiveFilters 
                    ? "Try adjusting or clearing your filters."
                    : "There are no matches available for the selected leagues."
                }
            </p>
        </div>
    );
}

const DEFAULT_LEAGUE_IDS = ['39', '140', '135', '78', '61']; // Premier League, La Liga, Serie A, Bundesliga, Ligue 1

export default function DashboardPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [countryLeagueData, setCountryLeagueData] = useState<CountryLeagueData[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [loadingFilters, setLoadingFilters] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [timeFilter, setTimeFilter] = useState('all');
  const [selectedLeagues, setSelectedLeagues] = useState<string[]>(DEFAULT_LEAGUE_IDS);
  const [dataSource, setDataSource] = useState<string>('');
  const { toast } = useToast();
  const isInitialMount = useRef(true);
  const [searchedMatches, setSearchedMatches] = useState<Match[] | null>(null);

  useEffect(() => {
    async function loadInitialData() {
      setLoadingFilters(true);
      setLoadingMatches(true);
      try {
        const [leagues, initialMatchData] = await Promise.all([
          getLeaguesGroupedByCountry(),
          getMatches(DEFAULT_LEAGUE_IDS)
        ]);
        
        if (leagues.length === 0 && process.env.NEXT_PUBLIC_FOOTBALL_API_KEY) {
            toast({
                variant: "destructive",
                title: "Live Data API Error",
                description: "Could not fetch live league data. Displaying mock data instead.",
            });
        }
        
        setCountryLeagueData(leagues);
        setMatches(initialMatchData.matches);
        setDataSource(initialMatchData.source);

      } catch (error) {
        console.error("Failed to load initial dashboard data", error);
        toast({
            variant: "destructive",
            title: "Error Loading Data",
            description: "Could not load initial dashboard data. Please try refreshing.",
        });
      } finally {
        setLoadingFilters(false);
        setLoadingMatches(false);
      }
    }
    loadInitialData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
     if (searchTerm.trim() !== '') {
        return;
    }

    async function fetchMatchesForSelection() {
      if (selectedLeagues.length === 0) {
        setMatches([]);
        return;
      }
      setLoadingMatches(true);
      try {
        const { matches: fetchedMatches, source } = await getMatches(selectedLeagues);
        setMatches(fetchedMatches);
        setDataSource(source);
      } catch (error) {
        console.error("Failed to fetch matches for selected leagues", error);
        toast({
            variant: "destructive",
            title: "Error Fetching Matches",
            description: "Could not load matches for the selected leagues.",
        });
        setMatches([]);
      } finally {
        setLoadingMatches(false);
      }
    }
    
    fetchMatchesForSelection();
  
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLeagues, searchTerm]);

   useEffect(() => {
      const trimmedSearch = searchTerm.trim();
      if (trimmedSearch === '') {
          setSearchedMatches(null);
          return;
      }

      const handler = setTimeout(async () => {
          setLoadingMatches(true);
          try {
              const { matches: foundMatches, source } = await searchFixturesByTeamName(trimmedSearch);
              setSearchedMatches(foundMatches);
              setDataSource(source);
              if (foundMatches.length === 0) {
                  toast({
                      title: "No Results",
                      description: `No matches found for "${trimmedSearch}".`,
                  });
              }
          } catch (error) {
              console.error("Failed to search matches:", error);
              toast({ variant: "destructive", title: "Search Error", description: "Could not perform search." });
          } finally {
              setLoadingMatches(false);
          }
      }, 500); // 500ms debounce

      return () => clearTimeout(handler);
  }, [searchTerm, toast]);

  const matchesToDisplay = searchedMatches !== null ? searchedMatches : matches;

  const upcomingMatches = useMemo(() => {
    const now = new Date();
    const upcoming = matchesToDisplay.filter(m => m.status === 'upcoming' || m.status === 'live');

    const timeFiltered = upcoming.filter(match => {
        if (timeFilter === 'all') return true;
        const matchDate = new Date(match.date);
        switch (timeFilter) {
            case 'today': return isToday(matchDate);
            case 'tomorrow': return isTomorrow(matchDate);
            case 'next48hrs': return isWithinInterval(matchDate, { start: now, end: addHours(now, 48) });
            case 'nextWeek': return isWithinInterval(matchDate, { start: now, end: addDays(now, 7) });
            default: return true;
        }
    });

    return timeFiltered.sort((a, b) => new Date(a.date).getTime() - new Date(a.date).getTime());
  }, [matchesToDisplay, timeFilter]);

  const finishedMatches = useMemo(() => {
    return matchesToDisplay
        .filter(m => m.status === 'finished')
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [matchesToDisplay]);

  const hasActiveFilters = searchTerm.length > 0 || (selectedLeagues.length > 0 && selectedLeagues.length !== DEFAULT_LEAGUE_IDS.length);

  return (
    <div className="container py-8">
      <div className="grid lg:grid-cols-[300px_1fr] gap-8">
        <aside className="hidden lg:block">
           {loadingFilters ? (
            <div className="space-y-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
           ) : (
            <CountryLeagueFilter 
              data={countryLeagueData}
              selectedLeagues={selectedLeagues}
              onSelectedLeaguesChange={setSelectedLeagues}
            />
           )}
        </aside>

        <main>
          <div className="flex flex-col space-y-6">
            <div className="flex justify-between items-center">
              <h1 className="text-3xl font-headline font-bold">Matches</h1>
              {dataSource && (
                <Badge variant="secondary" className="flex items-center gap-2">
                  <BarChart className="h-3 w-3" />
                  Data Source: {dataSource}
                </Badge>
              )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg bg-card">
                <div className="relative md:col-span-2">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Search teams..."
                        className="pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="md:col-span-2">
                    <Select value={timeFilter} onValueChange={setTimeFilter}>
                        <SelectTrigger>
                            <SelectValue placeholder="Filter by time..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Upcoming</SelectItem>
                            <SelectItem value="today">Today</SelectItem>
                            <SelectItem value="tomorrow">Tomorrow</SelectItem>
                            <SelectItem value="next48hrs">Next 48 Hours</SelectItem>
                            <SelectItem value="nextWeek">Next Week</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
            
            <div className="lg:hidden">
              {loadingFilters ? (
                 <Skeleton className="h-48 w-full" />
              ) : (
                <CountryLeagueFilter 
                  data={countryLeagueData}
                  selectedLeagues={selectedLeagues}
                  onSelectedLeaguesChange={setSelectedLeagues}
                />
              )}
            </div>

            <Tabs defaultValue="upcoming" className="w-full">
              <TabsList>
                <TabsTrigger value="upcoming">Upcoming ({upcomingMatches.length})</TabsTrigger>
                <TabsTrigger value="finished">Finished ({finishedMatches.length})</TabsTrigger>
              </TabsList>
              <TabsContent value="upcoming">
                {loadingMatches ? (
                  <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 mt-6">
                    {[...Array(6)].map((_, i) => <MatchCardSkeleton key={i} />)}
                  </div>
                ) : upcomingMatches.length > 0 ? (
                  <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 mt-6">
                    {upcomingMatches.map(match => (
                      <MatchCard key={match.id} match={match} />
                    ))}
                  </div>
                ) : (
                  <NoMatchesFound hasActiveFilters={hasActiveFilters} />
                )}
              </TabsContent>
              <TabsContent value="finished">
                 {loadingMatches ? (
                  <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 mt-6">
                    {[...Array(3)].map((_, i) => <MatchCardSkeleton key={i} />)}
                  </div>
                ) : finishedMatches.length > 0 ? (
                  <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 mt-6">
                    {finishedMatches.map(match => (
                      <MatchCard key={match.id} match={match} />
                    ))}
                  </div>
                ) : (
                    <NoMatchesFound hasActiveFilters={hasActiveFilters} />
                )}
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
    </div>
  );
}
