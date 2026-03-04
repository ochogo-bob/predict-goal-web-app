"use client";

import { useEffect, useState } from 'react';
import { footballService } from '@/lib/football-service';
import type { Match as ServiceMatch } from '@/lib/football-service';
import type { Match as UIMatch, Team } from '@/lib/types';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import MatchCard from '@/components/dashboard/match-card';
import MatchCardSkeleton from '@/components/dashboard/match-card-skeleton';
import { Badge } from '@/components/ui/badge';
import CountryLeagueFilter from '@/components/dashboard/country-league-filter';
import type { CountryLeagueData } from '@/components/dashboard/country-league-filter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { useDebounce } from '@/hooks/use-debounce';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

// Transformation function to bridge the data gap between the service and UI components
const transformMatchData = (serviceMatches: ServiceMatch[]): UIMatch[] => {
    // A fallback logo in case the placeholder images are not available
    const fallbackLogo = { id: 'placeholder', imageUrl: 'https://placehold.co/40x40', imageHint: 'logo' };
  
    return serviceMatches.map((m, index) => {
        // Cycle through placeholder images for variety
        const homeLogoData = PlaceHolderImages[index % PlaceHolderImages.length] || fallbackLogo;
        const awayLogoData = PlaceHolderImages[(index + 1) % PlaceHolderImages.length] || fallbackLogo;
      
        const homeTeam: Team = {
            name: m.homeTeam,
            logo: { id: homeLogoData.id, url: homeLogoData.imageUrl, hint: homeLogoData.imageHint }
        };

        const awayTeam: Team = {
            name: m.awayTeam,
            logo: { id: awayLogoData.id, url: awayLogoData.imageUrl, hint: awayLogoData.imageHint }
        };

        let status: 'upcoming' | 'finished' | 'live' = 'upcoming';
        const lowerCaseStatus = m.status?.toLowerCase();
        if (lowerCaseStatus === 'finished' || lowerCaseStatus === 'match finished') {
            status = 'finished';
        } else if (lowerCaseStatus === 'live' || lowerCaseStatus?.includes('live') || lowerCaseStatus === 'in play') {
            status = 'live';
        }
        
        return {
            id: m.id,
            source: m.source,
            homeTeam,
            awayTeam,
            date: m.date,
            status,
            result: (m.homeScore !== undefined && m.awayScore !== undefined) ? { homeScore: m.homeScore, awayScore: m.awayScore } : undefined,
            league: m.league,
            leagueId: m.leagueId,
        };
  });
};


export default function Dashboard() {
  const [matches, setMatches] = useState<UIMatch[]>([]);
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
        setLoading(false);
      }

      try {
        const leagueData = await Promise.resolve([]); // This is still a placeholder
        setFilterData(leagueData);
      } catch (error) {
        console.error("Could not fetch league data", error);
      } finally {
        setLoadingFilters(false);
      }
    }
    loadData();
  }, []);
  
  useEffect(() => {
    console.log('📊 Current matches:', matches.length);
    if(matches.length > 0) {
      console.log('📋 First match:', matches[0]);
    }
  }, [matches]);

  const displayedMatches = matches.filter(match => 
    debouncedSearchQuery 
        ? match.homeTeam.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) || 
          match.awayTeam.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) 
        : true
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
                          <MatchCard key={match.id} match={match} />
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
            <Link href="/debug/api-compare">API Compare Tool</Link>
        </Button>
      </div>
    </div>
  );
}
