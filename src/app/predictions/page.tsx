'use client';
import PredictionList from '@/components/predictions/prediction-list';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { collection, query, where, getDocs, type Timestamp } from 'firebase/firestore';
import { useFirebase } from '@/firebase/provider';
import { useEffect, useState } from 'react';
import { getMatches } from '@/lib/data';
import { Loader2 } from 'lucide-react';
import type { Match } from '@/lib/types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

// Define the Prediction type locally to match what Firestore returns
interface Prediction {
    id: string;
    matchId: string;
    predictedOutcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';
    predictedScore?: { home: number; away: number };
    createdAt: Timestamp;
    match: {
        homeTeamName: string;
        awayTeamName: string;
        date: string;
    }
}

interface AdvancedStats {
    total: number;
    correct: number;
    finishedCount: number;
    accuracy: number;
    exactScoresPredicted: number;
    exactScoresCorrect: number;
    exactScoreAccuracy: number;
    outcomeCounts: {
        homeWin: number;
        draw: number;
        awayWin: number;
    }
}

const COLORS = ['hsl(var(--primary))', 'hsl(var(--muted-foreground))', 'hsl(var(--accent))'];

export default function PredictionsPage() {
  const { user } = useAuth();
  const { db } = useFirebase();
  const [stats, setStats] = useState<AdvancedStats>({ total: 0, correct: 0, finishedCount: 0, accuracy: 0, exactScoresPredicted: 0, exactScoresCorrect: 0, exactScoreAccuracy: 0, outcomeCounts: { homeWin: 0, draw: 0, awayWin: 0 } });
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && db) {
      const fetchPredictionData = async () => {
        setLoading(true);
        
        try {
          const [matchData, predictionSnapshot] = await Promise.all([
            getMatches(),
            getDocs(query(collection(db, 'predictions'), where('userId', '==', user.uid)))
          ]);
          
          const fetchedMatches = matchData.matches;
          setMatches(fetchedMatches);
          
          const userPredictions = predictionSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Prediction));

          userPredictions.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
          setPredictions(userPredictions);

          let correctPredictions = 0;
          let exactScoresPredicted = 0;
          let exactScoresCorrect = 0;
          const outcomeCounts = { homeWin: 0, draw: 0, awayWin: 0};

          const finishedPredictions = userPredictions.filter(p => {
              const match = fetchedMatches.find(m => m.id === p.matchId);
              return match && match.status === 'finished';
          });

          userPredictions.forEach(p => {
            if (p.predictedOutcome === 'HOME_WIN') outcomeCounts.homeWin++;
            if (p.predictedOutcome === 'DRAW') outcomeCounts.draw++;
            if (p.predictedOutcome === 'AWAY_WIN') outcomeCounts.awayWin++;
          })

          finishedPredictions.forEach(p => {
              const match = fetchedMatches.find(m => m.id === p.matchId);
              if(!match || !match.result) return;

              let outcome: string;
              if (match.result.homeScore > match.result.awayScore) outcome = 'HOME_WIN';
              else if (match.result.homeScore < match.result.awayScore) outcome = 'AWAY_WIN';
              else outcome = 'DRAW';

              if(p.predictedOutcome === outcome) {
                  correctPredictions++;
              }
              
              if(p.predictedScore) {
                  exactScoresPredicted++;
                  if(p.predictedScore.home === match.result.homeScore && p.predictedScore.away === match.result.awayScore) {
                      exactScoresCorrect++;
                  }
              }
          });
          
          const totalFinished = finishedPredictions.length;
          setStats({
            total: userPredictions.length,
            correct: correctPredictions,
            finishedCount: totalFinished,
            accuracy: totalFinished > 0 ? (correctPredictions / totalFinished) * 100 : 0,
            exactScoresPredicted: exactScoresPredicted,
            exactScoresCorrect: exactScoresCorrect,
            exactScoreAccuracy: exactScoresPredicted > 0 ? (exactScoresCorrect / exactScoresPredicted) * 100 : 0,
            outcomeCounts: outcomeCounts,
          });
        } catch (error) {
            console.error("Failed to fetch prediction data:", error);
        } finally {
            setLoading(false);
        }
      };
      fetchPredictionData();
    } else {
        setLoading(false);
    }
  }, [user, db]);

  const pieData = [
      { name: 'Home Wins', value: stats.outcomeCounts.homeWin },
      { name: 'Draws', value: stats.outcomeCounts.draw },
      { name: 'Away Wins', value: stats.outcomeCounts.awayWin },
  ].filter(d => d.value > 0);

  return (
    <div className="container py-8">
      <div className="flex flex-col space-y-4 mb-8">
        <h1 className="text-3xl font-headline font-bold">My Predictions</h1>
        <p className="text-muted-foreground">
          Review your prediction history and track your accuracy.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <Card>
            <CardHeader>
                <CardTitle>Total Predictions</CardTitle>
                <CardDescription>All time</CardDescription>
            </CardHeader>
            <CardContent>
                {loading ? <Loader2 className="h-8 w-8 animate-spin" /> : <p className="text-4xl font-bold">{stats.total}</p>}
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>Overall Accuracy</CardTitle>
                <CardDescription>{stats.correct} / {stats.finishedCount} correct</CardDescription>
            </CardHeader>
            <CardContent>
                {loading ? <Loader2 className="h-8 w-8 animate-spin" /> : <p className="text-4xl font-bold">{stats.accuracy.toFixed(1)}%</p>}
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>Exact Score Accuracy</CardTitle>
                <CardDescription>{stats.exactScoresCorrect} / {stats.exactScoresPredicted} correct</CardDescription>
            </CardHeader>
            <CardContent>
                {loading ? <Loader2 className="h-8 w-8 animate-spin" /> : <p className="text-4xl font-bold">{stats.exactScoreAccuracy.toFixed(1)}%</p>}
            </CardContent>
        </Card>
         <Card>
            <CardHeader>
                <CardTitle>Prediction Breakdown</CardTitle>
                <CardDescription>Distribution of your predictions</CardDescription>
            </CardHeader>
            <CardContent>
                {loading ? <Loader2 className="h-8 w-8 animate-spin" /> : (
                    <div className="h-24 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={40} innerRadius={25} paddingAngle={5}>
                                    {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                </Pie>
                                <Tooltip formatter={(value, name) => [`${value} predictions`, name]} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </CardContent>
        </Card>
      </div>
      
      <PredictionList predictions={predictions} matches={matches} loading={loading} />
    </div>
  );
}
