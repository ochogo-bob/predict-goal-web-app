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

function NoMatchesFound() {
    return (
        <div className="text-center py-16 text-muted-foreground">
            <Search className="mx-auto h-12 w-12" />
            <h3 className="mt-4 text-lg font-semibold">No Matches Found</h3>
            <p className="mt-2 text-sm">Try adjusting your filters or check back later.</p>
        </div>
    );
}

export default function DashboardPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [timeFilter, setTimeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('startTime');
  
  useEffect(() => {
    async function loadMatches() {
      setLoading(true);
      const fetchedMatches = await getMatches();
      setMatches(fetchedMatches);
      setLoading(false);
    }
    loadMatches();
  }, []);
  
  const leaguePriority: { [key: string]: number } = {
    'Premier League': 1,
    'La Liga': 2,
    'Serie A': 3,
    'Bundesliga': 4,
  };

  const filteredAndSortedMatches = useMemo(() => {
    const now = new Date();
    
    return matches
        .filter(match =>
            match.homeTeam.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            match.awayTeam.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            match.league?.toLowerCase().includes(searchTerm.toLowerCase())
        )
        .filter(match => {
            if (match.status === 'finished' || timeFilter === 'all') {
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
        })
        .sort((a, b) => {
            if (sortBy === 'topLeagues') {
                const leagueA = a.league ? leaguePriority[a.league] || 99 : 99;
                const leagueB = b.league ? leaguePriority[b.league] || 99 : 99;
                if (leagueA !== leagueB) return leagueA - leagueB;
            }
            
            // If leagues are same or not sorting by league, sort by time
            if (a.status === 'finished' && b.status === 'finished') {
                return new Date(b.date).getTime() - new Date(a.date).getTime();
            }
            if (a.status !== 'finished' && b.status !== 'finished') {
                return new Date(a.date).getTime() - new Date(b.date).getTime();
            }
            return 0;
        });
  }, [matches, searchTerm, timeFilter, sortBy]);


  const upcomingMatches = filteredAndSortedMatches.filter(m => m.status === 'upcoming' || m.status === 'live');
  const finishedMatches = filteredAndSortedMatches.filter(m => m.status === 'finished');

  return (
    <div className="container py-8">
      <div className="flex flex-col space-y-6">
        <h1 className="text-3xl font-headline font-bold">Matches</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border rounded-lg bg-card">
            <div className="relative md:col-span-3 lg:col-span-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input 
                    placeholder="Search teams or leagues..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <Select value={timeFilter} onValueChange={setTimeFilter}>
                <SelectTrigger className="lg:col-span-1">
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
            <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="lg:col-span-1">
                    <SelectValue placeholder="Sort by..." />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="startTime">Start Time</SelectItem>
                    <SelectItem value="topLeagues">Top Leagues</SelectItem>
                </SelectContent>
            </Select>
        </div>


        <Tabs defaultValue="upcoming" className="w-full">
          <TabsList>
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="finished">Finished</TabsTrigger>
          </TabsList>
          <TabsContent value="upcoming">
            {loading ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-6">
                {[...Array(6)].map((_, i) => <MatchCardSkeleton key={i} />)}
              </div>
            ) : upcomingMatches.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-6">
                {upcomingMatches.map(match => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            ) : (
              <NoMatchesFound />
            )}
          </TabsContent>
          <TabsContent value="finished">
             {loading ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-6">
                {[...Array(3)].map((_, i) => <MatchCardSkeleton key={i} />)}
              </div>
            ) : finishedMatches.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-6">
                {finishedMatches.map(match => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            ) : (
                <NoMatchesFound />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
