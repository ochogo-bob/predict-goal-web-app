'use client'

import { useState, useEffect } from 'react';
import MatchCard from '@/components/dashboard/match-card';
import { getMatches } from '@/lib/data';
import { Match } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MatchCardSkeleton from '@/components/dashboard/match-card-skeleton';

export default function DashboardPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    async function loadMatches() {
      setLoading(true);
      const fetchedMatches = await getMatches();
      setMatches(fetchedMatches);
      setLoading(false);
    }
    loadMatches();
  }, []);

  const upcomingMatches = matches.filter(m => m.status === 'upcoming' || m.status === 'live').sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const finishedMatches = matches.filter(m => m.status === 'finished').sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="container py-8">
      <div className="flex flex-col space-y-4">
        <h1 className="text-3xl font-headline font-bold">Matches</h1>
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
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-6">
                {upcomingMatches.map(match => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            )}
          </TabsContent>
          <TabsContent value="finished">
             {loading ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-6">
                {[...Array(3)].map((_, i) => <MatchCardSkeleton key={i} />)}
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-6">
                {finishedMatches.map(match => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
