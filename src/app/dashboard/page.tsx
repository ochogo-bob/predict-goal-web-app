'use client'

import { useState, useEffect, useMemo } from 'react';
import MatchCard from '@/components/dashboard/match-card';
import { getMatches, getLeaguesGroupedByCountry } from '@/lib/data';
import { Match } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MatchCardSkeleton from '@/components/dashboard/match-card-skeleton';
import { Input } from '@/components/ui/input';
import { BarChart, Search, X } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { isToday, isTomorrow, isWithinInterval, addHours, addDays } from 'date-fns';
import CountryLeagueFilter from '@/components/dashboard/country-league-filter';
import type { CountryLeagueData } from '@/components/dashboard/country-league-filter';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardContent } from '@/components/ui/card';

function NoMatchesFound({ hasActiveFilters, isSearching, searchTerm }: { hasActiveFilters: boolean; isSearching: boolean; searchTerm: string }) {
    return (
        <div className="text-center py-16 text-muted-foreground">
            <Search className="mx-auto h-12 w-12" />
            <h3 className="mt-4 text-lg font-semibold">No Matches Found</h3>
            <p className="mt-2 text-sm">
                {isSearching
                    ? `Your search for "${searchTerm}" did not return any results.`
                    : hasActiveFilters
                    ? "Try adjusting or clearing your filters to find more matches."
                    : "There are no matches available for the selected leagues in the current time window."
                }
            </p>
        </div>
    );
}

// Default leagues to show on first load (ESPN Slugs)
const DEFAULT_LEAGUE_IDS = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'uefa.champions'];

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

  // --- DATA FETCHING ---

  useEffect(() => {
    async function loadFilterData() {
      setLoadingFilters(true);
      try {
        const leagues = await getLeaguesGroupedByCountry();
        setCountryLeagueData(leagues);
        if (leagues.length > 0) {
            setDataSource("ESPN Core API");
        } else {
            toast({ variant: "destructive", title: "API Error", description: "Could not fetch league data from the source." });
        }
      } catch (error: any) {
        console.error("Failed to load filter data", error);
        toast({ variant: "destructive", title: "Error Loading Filters", description: error.message || "Could not load country and league filters." });
      } finally {
        setLoadingFilters(false);
      }
    }
    loadFilterData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  useEffect(() => {
      if (selectedLeagues.length === 0) {
          setMatches([]);
          return;
      }
      setLoadingMatches(true);
      getMatches(selectedLeagues)
          .then(({ matches: fetchedMatches, source }) => {
              setMatches(fetchedMatches);
              setDataSource(source);
          })
          .catch(error => {
              console.error("Failed to fetch matches for selected leagues", error);
              toast({ variant: "destructive", title: "Error Fetching Matches", description: "Could not load matches for the selected leagues." });
              setMatches([]);
          })
          .finally(() => {
              setLoadingMatches(false);
          });
  }, [selectedLeagues, toast]);
  
  // --- MEMOIZED FILTERS ---
  const filteredMatches = useMemo(() => {
    let filtered = matches;

    // Time Filter
    const now = new Date();
    filtered = filtered.filter(match => {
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

    // Search term filter
    if (searchTerm.trim()) {
        const lowercasedSearch = searchTerm.toLowerCase();
        filtered = filtered.filter(match => 
            match.homeTeam.name.toLowerCase().includes(lowercasedSearch) ||
            match.awayTeam.name.toLowerCase().includes(lowercasedSearch)
        );
    }
    
    return filtered;
  }, [matches, timeFilter, searchTerm]);

  const upcomingMatches = useMemo(() => {
    return filteredMatches
        .filter(m => m.status === 'upcoming' || m.status === 'live')
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [filteredMatches]);

  const finishedMatches = useMemo(() => {
    return filteredMatches
        .filter(m => m.status === 'finished')
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [filteredMatches]);

  const isSearching = searchTerm.trim().length > 0;
  const hasActiveFilters = selectedLeagues.length > 0 && JSON.stringify(selectedLeagues.sort()) !== JSON.stringify(DEFAULT_LEAGUE_IDS.sort());

  return (
    <div className="container py-8">
      <div className="grid lg:grid-cols-[300px_1fr] gap-8">
        {/* --- Sidebar --- */}
        <aside className="hidden lg:block">
           {loadingFilters ? (
            <Card>
              <CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader>
              <CardContent className="space-y-4">
                 {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </CardContent>
            </Card>
           ) : (
            <CountryLeagueFilter 
              data={countryLeagueData}
              selectedLeagues={selectedLeagues}
              onSelectedLeaguesChange={setSelectedLeagues}
            />
           )}
        </aside>

        {/* --- Main Content --- */}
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
            
            {/* --- Filter Controls --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg bg-card">
                <div className="relative md:col-span-2">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Search teams..."
                        className="pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && (
                        <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                            <X className="h-5 w-5 text-muted-foreground hover:text-foreground" />
                        </button>
                    )}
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
            
            {/* --- Mobile Filter --- */}
            <div className="lg:hidden">
              {loadingFilters ? (
                 <Skeleton className="h-12 w-full" />
              ) : (
                <CountryLeagueFilter 
                  data={countryLeagueData}
                  selectedLeagues={selectedLeagues}
                  onSelectedLeaguesChange={setSelectedLeagues}
                />
              )}
            </div>

            {/* --- Match Tabs & Grid --- */}
            <Tabs defaultValue="upcoming" className="w-full">
              <TabsList className="w-full grid grid-cols-2">
                <TabsTrigger value="upcoming">Upcoming ({loadingMatches ? '...' : upcomingMatches.length})</TabsTrigger>
                <TabsTrigger value="finished">Finished ({loadingMatches ? '...' : finishedMatches.length})</TabsTrigger>
              </TabsList>
              <TabsContent value="upcoming">
                {loadingMatches ? (
                  <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 mt-6">
                    {[...Array(6)].map((_, i) => <MatchCardSkeleton key={i} />)}
                  </div>
                ) : upcomingMatches.length > 0 ? (
                  <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 mt-6">
                    {upcomingMatches.map(match => (
                      <MatchCard key={`${match.id}-${match.source}`} match={match} />
                    ))}
                  </div>
                ) : (
                  <NoMatchesFound hasActiveFilters={hasActiveFilters || selectedLeagues.length > 0} isSearching={isSearching} searchTerm={searchTerm} />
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
                      <MatchCard key={`${match.id}-${match.source}`} match={match} />
                    ))}
                  </div>
                ) : (
                    <NoMatchesFound hasActiveFilters={hasActiveFilters || selectedLeagues.length > 0} isSearching={isSearching} searchTerm={searchTerm} />
                )}
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
    </div>
  );
}
