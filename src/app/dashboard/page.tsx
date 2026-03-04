"use client";

import { useEffect, useState } from 'react';
import { footballService } from '@/lib/football-service';
import type { Match } from '@/lib/football-service';
import MatchCard from '@/components/dashboard/match-card';
import MatchCardSkeleton from '@/components/dashboard/match-card-skeleton';
import { Badge } from '@/components/ui/badge';
import CountryLeagueFilter from '@/components/dashboard/country-league-filter';
import type { CountryLeagueData } from '@/components/dashboard/country-league-filter';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { useDebounce } from '@/hooks/use-debounce';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function Dashboard() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState('');
  const [filterData, setFilterData] = useState<CountryLeagueData[]>([]);
  const [loadingFilters, setLoadingFilters] = useState(true);
  const [selectedLeagues, setSelectedLeagues] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setLoadingFilters(true);
      
      // Fetch matches first
      try {
        const matchesData = await footballService.getMatches({});
        setMatches(matchesData);
        if (matchesData.length > 0) {
          setDataSource(matchesData[0].source);
        }
      } catch (error) {
        console.error("Could not fetch match data", error);
      } finally {
        setLoading(false);
      }

      // Fetch filter data
      try {
        // This is a placeholder, will be replaced with a proper implementation
        const leagueData = await Promise.resolve([]);
        setFilterData(leagueData);
      } catch (error) {
        console.error("Could not fetch league data", error);
      } finally {
        setLoadingFilters(false);
      }
    }
    loadData();
  }, []);
  
  // Debug log for matches
  useEffect(() => {
    console.log('📊 Current matches:', matches.length);
    if(matches.length > 0) {
      console.log('📋 First match:', matches[0]);
    }
  }, [matches]);


  const displayedMatches = matches.filter(match => 
    searchQuery ? match.homeTeam.toLowerCase().includes(searchQuery.toLowerCase()) || match.awayTeam.toLowerCase().includes(searchQuery.toLowerCase()) : true
  );

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-3xl font-headline font-bold">Matches</h1>
        {dataSource && (
            <Badge variant={
                dataSource === 'espn' ? 'default' : dataSource === 'api-football' ? 'secondary' : 'outline'
            }>
            📡 Data Source: {dataSource.toUpperCase()}
            </Badge>
        )}
      </div>

      <div className="grid lg:grid-cols-[300px_1fr] gap-8 items-start">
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
                data={filterData} 
                selectedLeagues={selectedLeagues} 
                onSelectedLeaguesChange={setSelectedLeagues}
             />
           )}
        </aside>

        <main className="space-y-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input 
              placeholder="Search for a team..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          {loading ? (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {[...Array(6)].map((_, i) => <MatchCardSkeleton key={i} />)}
              </div>
          ) : (
            <>
              {displayedMatches.length > 0 ? (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {displayedMatches.map(match => (
                          // MatchCard expects a different data structure, so we adapt it here.
                          // This is a temporary solution.
                          <div key={match.id} className="border p-4 rounded-lg shadow-sm bg-card">
                             <div className="flex justify-between items-center">
                                <div className="font-bold w-2/5 truncate">{match.homeTeam}</div>
                                <div className="text-muted-foreground text-sm">vs</div>
                                <div className="font-bold w-2/5 truncate text-right">{match.awayTeam}</div>
                             </div>
                             <div className="text-center text-sm text-muted-foreground mt-2">
                                {new Date(match.date).toLocaleDateString()}
                             </div>
                             <div className="text-center text-xs text-muted-foreground mt-1">
                                {match.league}
                             </div>
                          </div>
                      ))}
                  </div>
              ) : (
                  <p className="col-span-full text-center text-muted-foreground py-16">
                    {searchQuery ? `No matches found for "${searchQuery}"` : "No matches found for the selected criteria."}
                  </p>
              )}
            </>
          )}
        </main>
      </div>
       <div className="fixed bottom-4 right-4">
        <Button asChild>
            <Link href="/debug/api-compare">API-Compare Tool</Link>
        </Button>
      </div>
    </div>
  );
}
