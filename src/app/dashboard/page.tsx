"use client";

import { useEffect, useState } from 'react';
import { footballService } from '@/lib/data';
import { Match, CountryLeagueData } from '@/lib/types';
import MatchCard from '@/components/dashboard/match-card';
import MatchCardSkeleton from '@/components/dashboard/match-card-skeleton';
import { Badge } from '@/components/ui/badge';
import CountryLeagueFilter from '@/components/dashboard/country-league-filter';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { useDebounce } from '@/hooks/use-debounce';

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

      // Fetch filter data first
      try {
        const leagueData = await footballService.getLeaguesGroupedByCountry(['England', 'Spain', 'Italy', 'Germany', 'France']);
        setFilterData(leagueData);
      } catch (error) {
        console.error("Could not fetch league data", error);
      } finally {
        setLoadingFilters(false);
      }

      // Fetch matches
      try {
        const matchesData = await footballService.getMatches({
            leagues: ['39', '140', '78', '135', '61'], // Premier League, La Liga, Bundesliga, Serie A, Ligue 1
        });
        setMatches(matchesData);
        if (matchesData.length > 0) {
          setDataSource(matchesData[0].source);
        }
      } catch (error) {
        console.error("Could not fetch match data", error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Effect to re-fetch matches when filters change
  useEffect(() => {
    async function fetchFilteredMatches() {
      if (selectedLeagues.length > 0) {
        setLoading(true);
        try {
          const matchesData = await footballService.getMatches({ leagues: selectedLeagues });
          setMatches(matchesData);
           if (matchesData.length > 0) {
            setDataSource(matchesData[0].source);
          }
        } catch (error) {
          console.error("Could not fetch filtered matches", error);
        } finally {
          setLoading(false);
        }
      }
    }
    fetchFilteredMatches();
  }, [selectedLeagues]);

  // Effect for search functionality
  useEffect(() => {
      async function fetchSearchedMatches() {
          if(debouncedSearchQuery) {
              setLoading(true);
              try {
                  const matchesData = await footballService.getMatches({search: debouncedSearchQuery});
                  setMatches(matchesData);
                  if (matchesData.length > 0) {
                    setDataSource(matchesData[0].source);
                  }
              } catch (error) {
                  console.error("Could not fetch searched matches", error);
              } finally {
                  setLoading(false);
              }
          }
      }
      fetchSearchedMatches();
  }, [debouncedSearchQuery]);

  const displayedMatches = matches;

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
                          <MatchCard key={`${match.id}-${match.source}`} match={match} />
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
    </div>
  );
}
