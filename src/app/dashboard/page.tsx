"use client";

import { useEffect, useState } from 'react';
import { footballService, Match, League } from '@/lib/football-service';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function Dashboard() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState('');
  const [leagues, setLeagues] = useState<League[]>([]);
  const [selectedLeagues, setSelectedLeagues] = useState<string[]>([]);


  useEffect(() => {
    async function loadData() {
      setLoading(true);
      
      // Load leagues for filter
      const leaguesData = await footballService.getLeaguesByCountry('England');
      setLeagues(leaguesData);

      // Load matches
      const matchesData = await footballService.getMatches({});
      setMatches(matchesData);
      
      // Identify source from first match
      if (matchesData.length > 0) {
        setDataSource(matchesData[0].source);
      }
      
      setLoading(false);
    }
    
    loadData();
  }, []);

  const handleLeagueSelection = (leagueId: string) => {
    setSelectedLeagues(prev => 
      prev.includes(leagueId) 
        ? prev.filter(id => id !== leagueId)
        : [...prev, leagueId]
    );
  };
  
  const filteredMatches = matches.filter(match => 
    selectedLeagues.length === 0 || selectedLeagues.includes(match.leagueId || '')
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
      
      <div className="grid lg:grid-cols-[300px_1fr] gap-8">
        <aside>
            <Card>
                <CardHeader>
                    <CardTitle>Filter by League</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                    {leagues.length > 0 ? leagues.map(league => (
                        <div key={league.id} className="flex items-center">
                        <input type="checkbox" id={league.id} className="mr-2" onChange={() => handleLeagueSelection(league.id)} checked={selectedLeagues.includes(league.id)} />
                        <label htmlFor={league.id} className="flex items-center cursor-pointer">
                            {league.logo && (
                                <Image src={league.logo} alt={league.name} width={16} height={16} className="mr-2 bg-white rounded-full object-contain" />
                            )}
                            <span className="text-sm">{league.name}</span>
                        </label>
                        </div>
                    )) : (
                        <p className="text-sm text-muted-foreground">No leagues found.</p>
                    )}
                    </div>
                </CardContent>
            </Card>
        </aside>

        <main>
            {loading ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredMatches.length > 0 ? filteredMatches.map(match => (
                    <Card key={`${match.id}-${match.source}`} className="flex flex-col justify-between">
                        <CardHeader>
                            <CardTitle className="text-base truncate">{match.homeTeam} vs {match.awayTeam}</CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm text-muted-foreground">
                            <p>{match.league}</p>
                            <p>{match.date} • {match.time}</p>
                            <p>Status: {match.status}</p>
                        </CardContent>
                    </Card>
                )) : (
                    <p className="col-span-full text-center text-muted-foreground">No matches found for the selected criteria.</p>
                )}
                </div>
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
