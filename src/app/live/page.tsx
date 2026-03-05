
"use client";

import { useEffect, useState, useCallback, useRef } from 'react';
import { footballService } from '@/lib/football-service';
import type { Match as ServiceMatch } from '@/lib/football-service';
import type { Match as UIMatch, Team } from '@/lib/types';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { cn } from '@/lib/utils';

import LiveMatchCard from '@/components/live/live-match-card';
import LiveMatchCardSkeleton from '@/components/live/live-match-card-skeleton';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

// This function needs to be here or in a shared lib
const transformMatchData = (serviceMatches: ServiceMatch[]): UIMatch[] => {
    const fallbackLogo = { id: 'placeholder', imageUrl: 'https://placehold.co/40x40', imageHint: 'logo' };
  
    return serviceMatches.map((m, index) => {
        const homeLogoData = PlaceHolderImages.find(p => m.homeTeam.includes(p.description)) || PlaceHolderImages[index % PlaceHolderImages.length] || fallbackLogo;
        const awayLogoData = PlaceHolderImages.find(p => m.awayTeam.includes(p.description)) || PlaceHolderImages[(index + 1) % PlaceHolderImages.length] || fallbackLogo;
      
        const homeTeam: Team = { name: m.homeTeam, logo: { id: homeLogoData.id, url: homeLogoData.imageUrl, hint: homeLogoData.imageHint } };
        const awayTeam: Team = { name: m.awayTeam, logo: { id: awayLogoData.id, url: awayLogoData.imageUrl, hint: awayLogoData.imageHint } };

        let status: 'upcoming' | 'finished' | 'live' = 'upcoming';
        const rawStatus = m.status || '';
        const lowerCaseStatus = rawStatus.toLowerCase().trim().replace(/_/g, ' ');
        const elapsedString = String(m.elapsed || '').toLowerCase().trim();
        
        if (m.source === 'football-data') {
            const fdStatus = (rawStatus || '').toUpperCase();
            // A score of `null` is provided for upcoming matches. A non-null score means it's finished.
            const hasFullTimeScore = m.homeScore !== undefined && m.homeScore !== null;
            
            if (fdStatus === 'FINISHED' || hasFullTimeScore) {
                status = 'finished';
            } else if (['IN_PLAY', 'LIVE', 'PAUSED'].includes(fdStatus)) {
                status = 'live';
            } else { // TIMED, SCHEDULED, POSTPONED etc.
                status = 'upcoming';
            }
        } else { // Logic for other APIs like TheSportsDB, ESPN
            const finishedKeywords = ['match finished', 'ft', 'full time', 'finished', 'match completed', 'terminé', 'finalizado', 'aet', 'match ended', 'ft-et', 'aet-ft', 'final'];
            const liveKeywords = ['live', 'in play', '1h', '2h', 'ht', 'et', 'bt', 'p', 'susp', 'int', '1st half', '2nd half', 'first half', 'second half', 'in progress', 'playing', 'half time'];

            if (finishedKeywords.some(keyword => lowerCaseStatus.includes(keyword)) || elapsedString === 'ft' || elapsedString === 'full time') {
                status = 'finished';
            } else if (liveKeywords.some(keyword => lowerCaseStatus.includes(keyword)) || (m.elapsed && !isNaN(Number(m.elapsed)) && Number(m.elapsed) > 0)) {
                status = 'live';
            }
        }
        
        const displayElapsed = !isNaN(Number(m.elapsed)) ? Number(m.elapsed) : undefined;
        
        return {
            id: m.id,
            source: m.source,
            homeTeam,
            awayTeam,
            date: m.date,
            status,
            rawStatus,
            elapsed: displayElapsed,
            result: (m.homeScore !== undefined && m.awayScore !== undefined) ? { homeScore: m.homeScore, awayScore: m.awayScore } : undefined,
            league: m.league,
            leagueId: m.leagueId,
        };
  });
};

export default function LiveScoresPage() {
    const [matches, setMatches] = useState<UIMatch[]>([]);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const [updatedMatchIds, setUpdatedMatchIds] = useState<Set<string>>(new Set());

    const previousMatchesRef = useRef<Map<string, UIMatch>>(new Map());

    const POLLING_INTERVAL = 30 * 1000; // 30 seconds

    const loadLiveMatches = useCallback(async (isInitialLoad = false) => {
        if(isInitialLoad) setLoading(true);

        try {
            const liveMatchesData = await footballService.getLiveMatches();
            const allFetchedMatches = transformMatchData(liveMatchesData);

            // Filter for live matches immediately
            const currentlyLiveMatches = allFetchedMatches.filter(m => m.status === 'live');

            const newUpdatedIds = new Set<string>();
            const currentMatchesMap = new Map(currentlyLiveMatches.map(m => [m.id, m]));
            const previousMatchesMap = previousMatchesRef.current;

            if (previousMatchesMap.size > 0) {
                currentMatchesMap.forEach((currentMatch, matchId) => {
                    const previousMatch = previousMatchesMap.get(matchId);
                    if (previousMatch) {
                        const currentScore = `${currentMatch.result?.homeScore}-${currentMatch.result?.awayScore}`;
                        const previousScore = `${previousMatch.result?.homeScore}-${previousMatch.result?.awayScore}`;
                        if(currentScore !== previousScore) {
                            newUpdatedIds.add(matchId);
                        }
                    }
                });
            }

            setMatches(currentlyLiveMatches);
            setUpdatedMatchIds(newUpdatedIds);
            
            // Remove the animation class after a short delay
            if (newUpdatedIds.size > 0) {
                setTimeout(() => setUpdatedMatchIds(new Set()), 1500);
            }

            previousMatchesRef.current = currentMatchesMap;

        } catch (error) {
            console.error("Could not fetch live match data", error);
        } finally {
            if(isInitialLoad) setLoading(false);
            setLastUpdated(new Date());
        }
    }, []);

    useEffect(() => {
        loadLiveMatches(true); // Initial load
        const intervalId = setInterval(() => loadLiveMatches(false), POLLING_INTERVAL);

        return () => clearInterval(intervalId);
    }, [loadLiveMatches]);


    return (
        <div className="container mx-auto p-4 space-y-6">
            <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-3">
                        <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                        </span>
                        Live Scores
                    </h1>
                    <Button variant="ghost" size="icon" onClick={() => loadLiveMatches(true)} disabled={loading} aria-label="Refresh matches">
                        <RefreshCw className={cn("h-5 w-5", loading && "animate-spin")} />
                    </Button>
                </div>
            </div>

            {loading ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {[...Array(3)].map((_, i) => <LiveMatchCardSkeleton key={i} />)}
                </div>
            ) : matches.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {matches.map(match => (
                        <LiveMatchCard key={match.id} match={match} isRecentUpdate={updatedMatchIds.has(match.id)} />
                    ))}
                </div>
            ) : (
                <div className="text-center text-muted-foreground py-16 border-2 border-dashed rounded-lg">
                    <h2 className="text-xl font-semibold">No Live Matches</h2>
                    <p>There are no matches currently in play.</p>
                </div>
            )}
        </div>
    );
}

    