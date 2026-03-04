'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { format } from 'date-fns';

import { footballService } from '@/lib/football-service';
import type { Match as ServiceMatch } from '@/lib/football-service';
import { Match, Team } from '@/lib/types';
import { PlaceHolderImages } from '@/lib/placeholder-images';

import { useAuth } from '@/hooks/use-auth';
import { useFirebase } from '@/firebase/provider';
import { useToast } from '@/hooks/use-toast';
import { getAIInsights } from '@/lib/actions';
import { getNoteForMatch, saveNoteForMatch, getCachedInsight, cacheInsight } from '@/lib/firebase-actions';
import { GenerateMatchInsightsOutput } from '@/ai/insights-schema';
import { useDebounce } from '@/hooks/use-debounce';

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Bot, Save, Pencil, BrainCircuit, ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import ProbabilityChart from '@/components/dashboard/probability-chart';
import { ScrollArea } from '@/components/ui/scroll-area';


const transformServiceMatch = (serviceMatch: ServiceMatch): Match => {
  const fallbackLogo = { id: 'placeholder', imageUrl: 'https://placehold.co/40x40', imageHint: 'logo' };

  const homeLogoData = PlaceHolderImages.find(p => serviceMatch.homeTeam.includes(p.description)) || PlaceHolderImages[0] || fallbackLogo;
  const awayLogoData = PlaceHolderImages.find(p => serviceMatch.awayTeam.includes(p.description)) || PlaceHolderImages[1] || fallbackLogo;

  const homeTeam: Team = {
    name: serviceMatch.homeTeam,
    logo: { id: homeLogoData.id, url: homeLogoData.imageUrl, hint: homeLogoData.imageHint }
  };

  const awayTeam: Team = {
    name: serviceMatch.awayTeam,
    logo: { id: awayLogoData.id, url: awayLogoData.imageUrl, hint: awayLogoData.imageHint }
  };

  let status: 'upcoming' | 'finished' | 'live' = 'upcoming';
  const lowerCaseStatus = serviceMatch.status?.toLowerCase();
  if (lowerCaseStatus === 'finished' || lowerCaseStatus === 'match finished') {
    status = 'finished';
  } else if (lowerCaseStatus === 'live' || lowerCaseStatus?.includes('live') || lowerCaseStatus === 'in play') {
    status = 'live';
  }

  return {
    id: serviceMatch.id,
    source: serviceMatch.source,
    homeTeam,
    awayTeam,
    date: serviceMatch.date,
    status,
    result: (serviceMatch.homeScore !== undefined && serviceMatch.awayScore !== undefined) ? { homeScore: serviceMatch.homeScore, awayScore: serviceMatch.awayScore } : undefined,
    league: serviceMatch.league,
    leagueId: serviceMatch.leagueId,
  };
};

const getConfidenceColor = (level: 'High' | 'Medium' | 'Low') => {
    switch (level) {
      case 'High': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'Medium': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'Low': return 'bg-red-500/20 text-red-400 border-red-500/30';
    }
}

function AIInsightCard({ match, insights, loading }: { match: Match, insights: GenerateMatchInsightsOutput | null, loading: boolean }) {
     if (loading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Bot className="w-6 h-6 text-accent" /> AI Match Analysis</CardTitle>
                </CardHeader>
                <CardContent className="h-96 flex items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="ml-4 text-muted-foreground">Generating insights...</p>
                </CardContent>
            </Card>
        );
    }

    if (!insights) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Bot className="w-6 h-6 text-accent" /> AI Match Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">Could not load AI insights for this match.</p>
                </CardContent>
            </Card>
        )
    }
    
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 font-headline"><Bot className="w-6 h-6 text-accent" /> AI Match Analysis</CardTitle>
                <CardDescription>AI-powered predictions and key factors.</CardDescription>
            </CardHeader>
            <CardContent>
                <ScrollArea className="max-h-[70vh] -mr-6 pr-6">
                    <div className="space-y-6">
                        <div>
                            <h3 className="font-semibold font-headline mb-2">Outcome Probability</h3>
                            <div className="h-48">
                            <ProbabilityChart
                                homeWin={insights.homeWinProbability}
                                draw={insights.drawProbability}
                                awayWin={insights.awayWinProbability}
                                homeTeamName={match.homeTeam.name}
                                awayTeamName={match.awayTeam.name}
                            />
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <div className="flex flex-col space-y-2 bg-secondary/50 p-3 rounded-lg">
                                <p className="text-sm text-muted-foreground">Predicted Outcome</p>
                                <p className="font-bold text-lg font-headline">{insights.predictedOutcome}</p>
                            </div>
                            <div className="flex flex-col space-y-2 bg-secondary/50 p-3 rounded-lg text-right">
                                <p className="text-sm text-muted-foreground">Confidence</p>
                                <div className="flex justify-end">
                                <Badge variant="outline" className={getConfidenceColor(insights.confidenceLevel)}>{insights.confidenceLevel}</Badge>
                                </div>
                            </div>
                        </div>
                            
                        {insights.difficultyScore && (
                            <div className="flex justify-between items-center bg-secondary/50 p-3 rounded-lg">
                            <div className="flex items-center gap-2">
                                <BrainCircuit className="w-5 h-5 text-muted-foreground" />
                                <p className="text-sm font-medium">Prediction Difficulty</p>
                            </div>
                            <p className="font-bold text-lg font-headline">{insights.difficultyScore} / 10</p>
                        </div>
                        )}
                            
                        {insights.valueBet && (
                        <div className="bg-accent/10 border border-accent/20 p-3 rounded-lg">
                            <p className="text-sm font-bold text-accent-foreground mb-1">Value Bet</p>
                            <p className="text-xs text-accent-foreground/80">{insights.valueBet}</p>
                        </div>
                        )}

                        <div>
                        <h3 className="font-semibold font-headline mb-2">Key Insights</h3>
                        <p className="text-sm text-muted-foreground bg-secondary/30 p-4 rounded-md border border-border">
                            {insights.insights}
                        </p>
                        </div>
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>
    );
}

function UserNotesCard({ matchId }: { matchId: string }) {
    const { user } = useAuth();
    const { db } = useFirebase();
    const { toast } = useToast();
    
    const [note, setNote] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    
    const debouncedNote = useDebounce(note, 1000);

    useEffect(() => {
        if (user && db) {
            setIsLoading(true);
            getNoteForMatch(db, user.uid, matchId)
                .then(content => {
                    if (content) setNote(content);
                })
                .finally(() => setIsLoading(false));
        } else {
            setIsLoading(false);
        }
    }, [user, db, matchId]);
    
    const handleSaveNote = async () => {
        if (!user || !db) return;
        setIsSaving(true);
        try {
            await saveNoteForMatch(db, user.uid, matchId, note);
            toast({ title: 'Note Saved!', description: 'Your analysis notes have been saved.' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not save your note.' });
        } finally {
            setIsSaving(false);
        }
    };
    
    if (!user) return null;
    
    return (
         <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 font-headline"><Pencil className="w-6 h-6 text-accent" /> My Analysis Notes</CardTitle>
                <CardDescription>Jot down your thoughts and analysis for this match.</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <Skeleton className="w-full h-48" />
                ) : (
                    <Textarea 
                        placeholder="e.g., 'Home team has a strong defense but their main striker is injured...'"
                        className="h-48"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                    />
                )}
            </CardContent>
            <CardFooter className="justify-end">
                <Button onClick={handleSaveNote} disabled={isSaving}>
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Save Note
                </Button>
            </CardFooter>
        </Card>
    );
}


export default function MatchAnalysisPage() {
  const params = useParams();
  const matchId = params.matchId as string;
  const { user } = useAuth();
  const { db } = useFirebase();
  const { toast } = useToast();

  const [match, setMatch] = useState<Match | null>(null);
  const [insights, setInsights] = useState<GenerateMatchInsightsOutput | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingInsights, setLoadingInsights] = useState(true);

  useEffect(() => {
    if (!matchId) return;

    const fetchMatchData = async () => {
      setLoading(true);
      try {
        const serviceMatch = await footballService.getMatchById(matchId);
        if (serviceMatch) {
          const transformedMatch = transformServiceMatch(serviceMatch);
          setMatch(transformedMatch);
        }
      } catch (error) {
        console.error("Failed to fetch match details", error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Could not load match details.',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchMatchData();
  }, [matchId, toast]);
  
  useEffect(() => {
    if (!match || !db) return;

    const fetchInsights = async () => {
        setLoadingInsights(true);
        try {
          const cached = await getCachedInsight(db, match.id);
          if (cached) {
            setInsights(cached);
            setLoadingInsights(false);
            return;
          }
          const result = await getAIInsights({
            homeTeamName: match.homeTeam.name,
            awayTeamName: match.awayTeam.name,
            matchDate: new Date(match.date).toISOString().split('T')[0],
            homeTeamForm: match.homeTeamForm,
            awayTeamForm: match.awayTeamForm,
            headToHeadRecords: match.headToHead,
            historicalMatchData: match.historicalData,
          });
          setInsights(result);
          await cacheInsight(db, match.id, result);
        } catch (error) {
          toast({
            variant: 'destructive',
            title: 'Error fetching AI Insights',
            description: 'Could not generate insights for this match.',
          });
        } finally {
          setLoadingInsights(false);
        }
      };

      fetchInsights();

  }, [match, db, toast]);

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!match) {
    return (
      <div className="container py-8 text-center">
        <h2 className="text-2xl font-bold">Match Not Found</h2>
        <p className="text-muted-foreground">Could not find details for this match.</p>
        <Button asChild variant="link" className="mt-4">
            <Link href="/dashboard">Back to Dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container py-8 space-y-8">
        <div>
            <Button asChild variant="ghost" className="mb-4">
                <Link href="/dashboard"><ArrowLeft className="mr-2" /> Back to Dashboard</Link>
            </Button>
            <Card>
                <CardHeader>
                     <div className="flex justify-between items-center">
                        <div className="flex items-center gap-4 w-2/5">
                            <Image src={match.homeTeam.logo.url} alt={match.homeTeam.name} width={56} height={56} className="rounded-full bg-secondary object-contain p-1" />
                            <h1 className="text-3xl font-headline font-bold truncate">{match.homeTeam.name}</h1>
                        </div>
                        <div className="text-center">
                             {match.status === 'finished' && match.result ? (
                                <>
                                    <p className="text-sm text-muted-foreground">Final Score</p>
                                    <p className="text-5xl font-bold font-headline">{match.result.homeScore} - {match.result.awayScore}</p>
                                </>
                            ) : (
                                <>
                                    <p className="text-sm text-muted-foreground">{format(new Date(match.date), 'EEE, MMM d')}</p>
                                    <p className="text-2xl font-bold font-headline">{format(new Date(match.date), 'p')}</p>
                                </>
                            )}
                        </div>
                        <div className="flex items-center gap-4 w-2/5 justify-end text-right">
                             <h1 className="text-3xl font-headline font-bold truncate">{match.awayTeam.name}</h1>
                            <Image src={match.awayTeam.logo.url} alt={match.awayTeam.name} width={56} height={56} className="rounded-full bg-secondary object-contain p-1" />
                        </div>
                    </div>
                </CardHeader>
            </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 items-start">
            <AIInsightCard match={match} insights={insights} loading={loadingInsights} />
            <UserNotesCard matchId={matchId} />
        </div>
    </div>
  );
}
