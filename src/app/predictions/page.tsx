'use client';
import PredictionList from '@/components/predictions/prediction-list';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useFirebase } from '@/firebase/provider';
import { useEffect, useState } from 'react';
import { mockMatches } from '@/lib/data';
import { Loader2 } from 'lucide-react';


export default function PredictionsPage() {
  const { user } = useAuth();
  const { db } = useFirebase();
  const [stats, setStats] = useState({ total: 0, correct: 0, accuracy: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && db) {
      const fetchPredictionStats = async () => {
        setLoading(true);
        const q = query(collection(db, 'predictions'), where('userId', '==', user.uid));
        const querySnapshot = await getDocs(q);
        const predictions = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        let correctPredictions = 0;
        const finishedPredictions = predictions.filter(p => {
            const match = mockMatches.find(m => m.id === p.matchId);
            return match && match.status === 'finished';
        });

        finishedPredictions.forEach(p => {
             const match = mockMatches.find(m => m.id === p.matchId);
             if(!match || !match.result) return;

             let outcome: string;
             if (match.result.homeScore > match.result.awayScore) outcome = 'HOME_WIN';
             else if (match.result.homeScore < match.result.awayScore) outcome = 'AWAY_WIN';
             else outcome = 'DRAW';

             if(p.predictedOutcome === outcome) {
                 correctPredictions++;
             }
        });
        
        const totalFinished = finishedPredictions.length;
        setStats({
          total: predictions.length,
          correct: correctPredictions,
          accuracy: totalFinished > 0 ? (correctPredictions / totalFinished) * 100 : 0,
        });
        setLoading(false);
      };
      fetchPredictionStats();
    } else if (!user) {
      setLoading(false);
    }
  }, [user, db]);


  return (
    <div className="container py-8">
      <div className="flex flex-col space-y-4 mb-8">
        <h1 className="text-3xl font-headline font-bold">My Predictions</h1>
        <p className="text-muted-foreground">
          Review your prediction history and track your accuracy.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-8">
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
                <CardTitle>Correct Predictions</CardTitle>
                <CardDescription>Finished matches</CardDescription>
            </CardHeader>
            <CardContent>
                 {loading ? <Loader2 className="h-8 w-8 animate-spin" /> : <p className="text-4xl font-bold">{stats.correct}</p>}
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>Accuracy</CardTitle>
                <CardDescription>Overall win rate</CardDescription>
            </CardHeader>
            <CardContent>
                {loading ? <Loader2 className="h-8 w-8 animate-spin" /> : <p className="text-4xl font-bold">{stats.accuracy.toFixed(1)}%</p>}
            </CardContent>
        </Card>
      </div>
      
      <PredictionList />
    </div>
  );
}
