'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { getMatchById } from '@/lib/data';
import { Match } from '@/lib/types';
import { GenerateMatchInsightsOutput } from '@/ai/insights-schema';
import { getAIInsights } from '@/lib/actions';
import { getCachedInsight, cacheInsight, getNoteForMatch, saveNoteForMatch } from '@/lib/firebase-actions';
import { useFirebase } from '@/firebase/provider';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Calendar, Clock, Trophy, Bot, Swords, BrainCircuit, ShieldAlert, FileText } from 'lucide-react';
import Image from 'next/image';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import ProbabilityChart from '@/components/dashboard/probability-chart';
import FormGuide from '@/components/analysis/form-guide';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';

export default function MatchAnalysisPage() {
  const params = useParams();
  const matchId = params.matchId as string;

  const [match, setMatch] = useState<Match | null>(null);
  const [insights, setInsights] = useState<GenerateMatchInsightsOutput | null>(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');
  const [isNoteLoading, setNoteLoading] = useState(true);
  const [isNoteSaving, setNoteSaving] = useState(false);
  
  const { db } = useFirebase();
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!matchId) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const matchData = await getMatchById(matchId);
        if (matchData) {
          setMatch(matchData);
          // Fetch insights after getting match data
          const cached = await getCachedInsight(db, matchData.id);
          if (cached) {
            setInsights(cached);
          } else {
            const insightResult = await getAIInsights({
              homeTeamName: matchData.homeTeam.name,
              awayTeamName: matchData.awayTeam.name,
              matchDate: new Date(matchData.date).toISOString().split('T')[0],
              homeTeamForm: matchData.homeTeamForm,
              awayTeamForm: matchData.awayTeamForm,
              headToHeadRecords: matchData.headToHead,
              historicalMatchData: matchData.historicalData,
            });
            setInsights(insightResult);
            await cacheInsight(db, matchData.id, insightResult);
          }
        }
      } catch (error) {
        console.error("Failed to fetch match data or insights", error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Could not load match analysis. Please try again later.',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [matchId, db, toast]);

  useEffect(() => {
    if (user && db && matchId) {
        const fetchNote = async () => {
            setNoteLoading(true);
            const existingNote = await getNoteForMatch(db, user.uid, matchId as string);
            if (existingNote) {
                setNote(existingNote);
            }
            setNoteLoading(false);
        };
        fetchNote();
    }
  }, [user, db, matchId]);

  const handleSaveNote = async () => {
    if (!user) return;
    setNoteSaving(true);
    try {
        await saveNoteForMatch(db, user.uid, matchId as string, note);
        toast({
            title: 'Note Saved',
            description: 'Your personal analysis notes have been saved.',
        });
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Error Saving Note',
            description: 'Could not save your notes. Please try again.',
        });
    } finally {
        setNoteSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="ml-4">Loading Analysis...</p>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="flex flex-col h-[calc(100vh-4rem)] w-full items-center justify-center text-center">
        <h2 className="text-2xl font-bold">Match Not Found</h2>
        <p className="text-muted-foreground">Could not find the analysis for this match.</p>
        <Button asChild variant="link" className="mt-4">
            <Link href="/dashboard">Back to Dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container py-8">
      {/* Header */}
      <Card className="mb-8">
        <CardContent className="p-6">
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-4 w-1/3">
                    <Image src={match.homeTeam.logo.url} alt={match.homeTeam.name} width={60} height={60} className="rounded-full bg-secondary object-contain p-1" />
                    <h2 className="text-2xl font-headline font-bold truncate">{match.homeTeam.name}</h2>
                </div>

                <div className="flex-grow text-center">
                    {match.status === 'finished' && match.result ? (
                        <>
                         <p className="text-5xl font-bold font-headline">{match.result.homeScore} - {match.result.awayScore}</p>
                         <p className="text-sm text-muted-foreground">Final Score</p>
                        </>
                    ) : (
                        <>
                        <p className="text-3xl font-bold font-headline">{format(new Date(match.date), 'p')}</p>
                        <p className="text-sm text-muted-foreground">{format(new Date(match.date), 'EEE, MMM d, yyyy')}</p>
                        </>
                    )}
                </div>

                <div className="flex items-center gap-4 w-1/3 justify-end">
                    <h2 className="text-2xl font-headline font-bold text-right truncate">{match.awayTeam.name}</h2>
                    <Image src={match.awayTeam.logo.url} alt={match.awayTeam.name} width={60} height={60} className="rounded-full bg-secondary object-contain p-1" />
                </div>
            </div>
            {match.league && (
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mt-4">
                    <Trophy className="w-4 h-4" />
                    <span>{match.league}</span>
                </div>
            )}
        </CardContent>
      </Card>
      
      {/* Analysis Grid */}
      <div className="grid md:grid-cols-3 gap-8">
        {/* Main Column */}
        <div className="md:col-span-2 space-y-8">
          {insights ? (
             <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 font-headline"><Bot className="text-accent"/>AI Analysis</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div>
                        <h3 className="font-semibold mb-2">Outcome Probability</h3>
                        <div className="h-60">
                         <ProbabilityChart homeWin={insights.homeWinProbability} draw={insights.drawProbability} awayWin={insights.awayWinProbability} homeTeamName={match.homeTeam.name} awayTeamName={match.awayTeam.name} />
                        </div>
                    </div>
                    <Separator />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                        <div>
                            <p className="text-sm text-muted-foreground">Prediction</p>
                            <p className="text-lg font-bold">{insights.predictedOutcome}</p>
                        </div>
                         <div>
                            <p className="text-sm text-muted-foreground">Confidence</p>
                            <p className="text-lg font-bold">{insights.confidenceLevel}</p>
                        </div>
                         <div>
                            <p className="text-sm text-muted-foreground">Difficulty</p>
                            <p className="text-lg font-bold">{insights.difficultyScore}/10</p>
                        </div>
                    </div>
                    {insights.valueBet && (
                        <div className="bg-accent/10 border border-accent/20 p-3 rounded-lg text-center">
                            <p className="text-sm font-bold text-accent-foreground mb-1">Value Bet Suggestion</p>
                            <p className="text-sm text-accent-foreground/80">{insights.valueBet}</p>
                        </div>
                    )}
                     <div>
                        <h3 className="font-semibold mb-2">Analyst Summary</h3>
                        <p className="text-sm text-muted-foreground bg-secondary/30 p-4 rounded-md border border-border">
                         {insights.insights}
                        </p>
                    </div>
                </CardContent>
            </Card>
          ) : (
            <Card>
                 <CardHeader><CardTitle>AI Analysis</CardTitle></CardHeader>
                 <CardContent className="flex items-center justify-center h-60">
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <p className="ml-2 text-muted-foreground">Generating Insights...</p>
                 </CardContent>
            </Card>
          )}
        </div>

        {/* Side Column */}
        <div className="space-y-8">
            <Card>
                <CardHeader><CardTitle className="font-headline">Form Guide</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{match.homeTeam.name}</span>
                        <FormGuide form={match.homeTeamForm} />
                    </div>
                     <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{match.awayTeam.name}</span>
                        <FormGuide form={match.awayTeamForm} />
                    </div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle className="font-headline flex items-center gap-2"><Swords />Head-to-Head</CardTitle></CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">{match.headToHead}</p>
                </CardContent>
            </Card>
             <Card>
                <CardHeader><CardTitle className="font-headline flex items-center gap-2"><ShieldAlert/>Key Absences</CardTitle></CardHeader>
                <CardContent>
                   {match.keyInjuriesAndSuspensions.length > 0 ? (
                     <ul className="space-y-2 text-sm text-muted-foreground">
                        {match.keyInjuriesAndSuspensions.map((player, i) => (
                            <li key={i} className="flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
                                {player}
                            </li>
                        ))}
                     </ul>
                   ) : (
                     <p className="text-sm text-muted-foreground">No significant injuries or suspensions reported for either team.</p>
                   )}
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle className="font-headline flex items-center gap-2"><FileText /> My Notes</CardTitle></CardHeader>
                <CardContent>
                    {isNoteLoading ? (
                    <Skeleton className="h-24 w-full" />
                    ) : (
                    <Textarea
                        placeholder="Add your personal analysis notes here..."
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="min-h-[100px]"
                    />
                    )}
                </CardContent>
                <CardFooter>
                    <Button onClick={handleSaveNote} disabled={isNoteSaving || isNoteLoading} className="w-full">
                        {isNoteSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Note
                    </Button>
                </CardFooter>
            </Card>
        </div>
      </div>
    </div>
  );
}
