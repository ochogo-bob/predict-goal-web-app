'use client'

import { useState, useEffect, useMemo } from 'react';
import MatchCard from '@/components/dashboard/match-card';
import { getMatches } from '@/lib/data';
import { Match } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MatchCardSkeleton from '@/components/dashboard/match-card-skeleton';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { isToday, isTomorrow, isWithinInterval, addHours, addDays } from 'date-fns';
import CountryLeagueFilter from '@/components/dashboard/country-league-filter';
import type { CountryLeagueData } from '@/components/dashboard/country-league-filter';

function NoMatchesFound({ hasActiveFilters }: { hasActiveFilters: boolean }) {
    return (
        <div className="text-center py-16 text-muted-foreground">
            <Search className="mx-auto h-12 w-12" />
            <h3 className="mt-4 text-lg font-semibold">No Matches Found</h3>
            <p className="mt-2 text-sm">
                {hasActiveFilters 
                    ? "Try adjusting or clearing your filters."
                    : "There are no matches available at this time."
                }
            </p>
        </div>
    );
}

export default function DashboardPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [timeFilter, setTimeFilter] = useState('all');
  const [selectedLeagues, setSelectedLeagues] = useState<string[]>([]);
  
  useEffect(() => {
    async function loadMatches() {
      setLoading(true);
      const fetchedMatches = await getMatches();
      setMatches(fetchedMatches);
      setLoading(false);
    }
    loadMatches();
  }, []);

  const countryLeagueData: CountryLeagueData = useMemo(() => {
    const countries = new Map<string, { leagues: Map<string, number> }>();
    matches.forEach(match => {
        if (!match.country || !match.league) return;

        if (!countries.has(match.country)) {
            countries.set(match.country, { leagues: new Map() });
        }
        const countryData = countries.get(match.country)!;
        countryData.leagues.set(match.league, (countryData.leagues.get(match.league) || 0) + 1);
    });

    return Array.from(countries.entries()).map(([country, data]) => ({
        name: country,
        leagues: Array.from(data.leagues.entries()).map(([league, count]) => ({
            name: league,
            count: count,
        })).sort((a, b) => a.name.localeCompare(b.name)),
        matchCount: Array.from(data.leagues.values()).reduce((sum, count) => sum + count, 0),
    })).sort((a, b) => a.name.localeCompare(b.name));
  }, [matches]);

  const baseFilteredMatches = useMemo(() => {
    let filtered = matches;

    if (searchTerm) {
        filtered = filtered.filter(match =>
            match.homeTeam.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            match.awayTeam.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            match.league?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }

    if (selectedLeagues.length > 0) {
        filtered = filtered.filter(match => match.league && selectedLeagues.includes(match.league));
    }
    
    return filtered;
  }, [matches, searchTerm, selectedLeagues]);

  const upcomingMatches = useMemo(() => {
    const now = new Date();
    const upcoming = baseFilteredMatches.filter(m => m.status === 'upcoming' || m.status === 'live');

    const timeFiltered = upcoming.filter(match => {
        if (timeFilter === 'all') {
          return true;
        }
        const matchDate = new Date(match.date);
        switch (timeFilter) {
            case 'today':
                return isToday(matchDate);
            case 'tomorrow':
                return isTomorrow(matchDate);
            case 'next48hrs':
                return isWithinInterval(matchDate, { start: now, end: addHours(now, 48) });
            case 'nextWeek':
                 return isWithinInterval(matchDate, { start: now, end: addDays(now, 7) });
            default:
                return true;
        }
    });

    return timeFiltered.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [baseFilteredMatches, timeFilter]);

  const finishedMatches = useMemo(() => {
    return baseFilteredMatches
        .filter(m => m.status === 'finished')
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [baseFilteredMatches]);

  const hasActiveFilters = searchTerm.length > 0 || selectedLeagues.length > 0;

  return (
    <div className="container py-8">
      <div className="grid lg:grid-cols-[300px_1fr] gap-8">
        <aside className="hidden lg:block">
           <CountryLeagueFilter 
             data={countryLeagueData}
             selectedLeagues={selectedLeagues}
             onSelectedLeaguesChange={setSelectedLeagues}
           />
        </aside>

        <main>
          <div className="flex flex-col space-y-6">
            <h1 className="text-3xl font-headline font-bold">Matches</h1>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg bg-card">
                <div className="relative md:col-span-2">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Search teams or leagues..."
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
              <CountryLeagueFilter 
                 data={countryLeagueData}
                 selectedLeagues={selectedLeagues}
                 onSelectedLeaguesChange={setSelectedLeagues}
              />
            </div>


            <Tabs defaultValue="upcoming" className="w-full">
              <TabsList>
                <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
                <TabsTrigger value="finished">Finished</TabsTrigger>
              </TabsList>
              <TabsContent value="upcoming">
                {loading ? (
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
                 {loading ? (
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
