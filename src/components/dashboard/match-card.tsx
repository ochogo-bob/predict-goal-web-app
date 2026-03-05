
'use client'

import { Match, Team } from '@/lib/types';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, Swords, Bot, Pencil, Trophy, CheckCircle2, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { useState, useEffect } from 'react';
import PredictionDialog from './prediction-dialog';
import { Badge } from '../ui/badge';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { useFirebase } from '@/firebase/provider';
import { getTeamBadge } from '@/lib/thesportsdb';


// A small hook to manage fetching and displaying the correct team logo.
// It prioritizes a fetched badge URL but falls back to the initial placeholder.
export const useTeamLogo = (team: Team) => {
    const [logoUrl, setLogoUrl] = useState(team.logo.url);
    const { db } = useFirebase();

    useEffect(() => {
        let isMounted = true;
        if (db) {
            getTeamBadge(db, team.name).then(url => {
                if (isMounted && url) {
                    setLogoUrl(url);
                }
            });
        }
        return () => { isMounted = false; };
    }, [db, team.name, team.logo.url]); // Add team.logo.url as dependency to reset on match change

    return logoUrl;
}


type MatchCardProps = {
  match: Match;
  predictionResult?: 'correct' | 'incorrect' | 'pending';
};

const UpcomingMatchCard = ({ match }: { match: Match }) => {
    const [isPredictionDialogOpen, setPredictionDialogOpen] = useState(false);
    const homeLogo = useTeamLogo(match.homeTeam);
    const awayLogo = useTeamLogo(match.awayTeam);
    
    return (
        <>
            <Card className={cn("flex flex-col justify-between transition-all hover:shadow-lg hover:shadow-primary/10 hover:-translate-y-1 h-full border-l-4", match.status === 'live' ? 'border-red-500' : 'border-primary')}>
                <CardHeader>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                         <div className="flex items-center gap-2">
                           <Trophy className="w-3 h-3" />
                           <span className="truncate max-w-[150px]">{match.league}</span>
                         </div>
                         <div className="flex items-center gap-2">
                            {match.source && <Badge variant="outline" className="text-[10px]">{match.source.replace('-',' ')}</Badge>}
                            {match.status === 'live' && 
                                <Badge variant="destructive" className="animate-pulse">
                                    LIVE {match.elapsed && `${match.elapsed}'`}
                                </Badge>
                            }
                         </div>
                    </div>
                </CardHeader>
                <CardContent className="flex-grow space-y-4 text-center">
                    <div className="flex justify-around items-center">
                         <div className="flex flex-col items-center gap-2 w-1/3">
                            <Image src={homeLogo} alt={match.homeTeam.name} width={40} height={40} className="rounded-full bg-secondary object-contain p-1" />
                            <span className="font-semibold font-headline text-sm text-center truncate w-full">{match.homeTeam.name}</span>
                        </div>
                        <div className={cn("font-bold", match.status === 'live' ? "text-2xl" : "text-lg text-muted-foreground")}>
                            {match.status === 'live' && match.result ? `${match.result.homeScore} - ${match.result.awayScore}` : 'vs'}
                        </div>
                        <div className="flex flex-col items-center gap-2 w-1/3">
                            <Image src={awayLogo} alt={match.awayTeam.name} width={40} height={40} className="rounded-full bg-secondary object-contain p-1" />
                            <span className="font-semibold font-headline text-sm text-center truncate w-full">{match.awayTeam.name}</span>
                        </div>
                    </div>
                    {match.status !== 'live' && (
                        <div className="flex flex-col items-center space-y-1 text-sm text-muted-foreground">
                            <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4" />
                                <span>{format(new Date(match.date), 'EEE, MMM d')}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4" />
                                <span>{format(new Date(match.date), 'p')}</span>
                            </div>
                        </div>
                    )}
                </CardContent>
                <CardFooter className="flex flex-col items-start gap-2">
                    <div className="flex w-full justify-between gap-2">
                        <Button asChild variant="secondary" className="w-full">
                            <Link href={`/analysis/${match.id}`}>
                                <Bot className="mr-2 h-4 w-4" />
                                Analyze
                            </Link>
                        </Button>
                        <Button className="w-full" onClick={() => setPredictionDialogOpen(true)} disabled={match.status === 'live'}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Predict
                        </Button>
                    </div>
                    {/* -- DEBUG BLOCK -- */}
                    <div className="text-xs border-t pt-2 mt-2 text-muted-foreground w-full font-mono">
                        <div><span className="font-semibold">Source:</span> {match.source || 'unknown'}</div>
                        <div><span className="font-semibold">Raw Status:</span> {match.rawStatus || 'N/A'}</div>
                        <div><span className="font-semibold">Mapped Status:</span> {match.status}</div>
                    </div>
                </CardFooter>
            </Card>
            <PredictionDialog match={match} isOpen={isPredictionDialogOpen} onOpenChange={setPredictionDialogOpen} />
        </>
    )
};

const FinishedMatchCard = ({ match, predictionResult }: MatchCardProps) => {
    const resultColor = predictionResult === 'correct' ? 'border-green-500' : predictionResult === 'incorrect' ? 'border-red-500' : 'border-border';
    const ResultIcon = predictionResult === 'correct' ? CheckCircle2 : predictionResult === 'incorrect' ? XCircle : null;
    const homeLogo = useTeamLogo(match.homeTeam);
    const awayLogo = useTeamLogo(match.awayTeam);

    return (
        <Card className={cn("flex flex-col justify-between transition-all hover:shadow-lg hover:shadow-primary/10 hover:-translate-y-1 h-full border-l-4", resultColor)}>
            <CardHeader>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <Trophy className="w-3 h-3" />
                        <span className="truncate max-w-[150px]">{match.league}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        {match.source && <Badge variant="outline" className="text-[10px]">{match.source.replace('-',' ')}</Badge>}
                        <Badge variant="outline">Final</Badge>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="flex-grow space-y-4 text-center">
                 <div className="flex justify-around items-center">
                    <div className="flex flex-col items-center gap-2 w-1/3">
                        <Image src={homeLogo} alt={match.homeTeam.name} width={40} height={40} className="rounded-full bg-secondary object-contain p-1" />
                        <span className="font-semibold font-headline text-sm text-center truncate w-full">{match.homeTeam.name}</span>
                    </div>
                    <div className="text-3xl font-bold font-headline">{match.result?.homeScore} - {match.result?.awayScore}</div>
                    <div className="flex flex-col items-center gap-2 w-1/3">
                        <Image src={awayLogo} alt={match.awayTeam.name} width={40} height={40} className="rounded-full bg-secondary object-contain p-1" />
                        <span className="font-semibold font-headline text-sm text-center truncate w-full">{match.awayTeam.name}</span>
                    </div>
                </div>
                {ResultIcon && (
                    <div className={cn("flex justify-center items-center gap-2 text-sm", {
                        'text-green-500': predictionResult === 'correct',
                        'text-red-500': predictionResult === 'incorrect'
                    })}>
                        <ResultIcon className="w-4 h-4" />
                        <span>Prediction: {predictionResult}</span>
                    </div>
                )}
            </CardContent>
            <CardFooter>
                 <Button asChild variant="secondary" className="w-full">
                    <Link href={`/analysis/${match.id}`}>
                        <Bot className="mr-2 h-4 w-4" />
                        View Analysis
                    </Link>
                </Button>
            </CardFooter>
        </Card>
    )
}


export default function MatchCard({ match, predictionResult = 'pending' }: MatchCardProps) {
  if (match.status === 'upcoming' || match.status === 'live') {
    return <UpcomingMatchCard match={match} />;
  }
  
  return <FinishedMatchCard match={match} predictionResult={predictionResult} />;
}
