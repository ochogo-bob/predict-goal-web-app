'use client'

import { useState, useEffect } from 'react';
import MatchCard from '@/components/dashboard/match-card';
import { getMatches } from '@/lib/data';
import { Match } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MatchCardSkeleton from '@/components/dashboard/match-card-skeleton';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

function NoMatchesFound() {
    return (
        <div className="text-center py-16 text-muted-foreground">
            <Search className="mx-auto h-12 w-12" />
            <h3 className="mt-4 text-lg font-semibold">No Matches Found</h3>
            <p className="mt-2 text-sm">Try adjusting your search or check back later.</p>
        </div>
    );
}

export default function DashboardPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  useEffect(() => {
    async function loadMatches() {
      setLoading(true);
      const fetchedMatches = await getMatches();
      setMatches(fetchedMatches);
      setLoading(false);
    }
    loadMatches();
  }, []);

  const filteredMatches = matches.filter(match =>
    match.homeTeam.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    match.awayTeam.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    match.league?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const upcomingMatches = filteredMatches.filter(m => m.status === 'upcoming' || m.status === 'live').sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const finishedMatches = filteredMatches.filter(m => m.status === 'finished').sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="container py-8">
      <div className="flex flex-col space-y-6">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
            <h1 className="text-3xl font-headline font-bold">Matches</h1>
            <div className="relative w-full md:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input 
                    placeholder="Search teams or leagues..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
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
