'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, orderBy, Timestamp } from 'firebase/firestore';
import { useFirebase } from '@/firebase/provider';
import { mockMatches } from '@/lib/data';

interface Prediction {
    id: string;
    matchId: string;
    predictedOutcome: string;
    predictedScore?: { home: number; away: number };
    createdAt: Timestamp;
    match: {
        homeTeamName: string;
        awayTeamName: string;
        date: string;
    }
}

export default function PredictionList() {
    const { user } = useAuth();
    const { db } = useFirebase();
    const [predictions, setPredictions] = useState<Prediction[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user && db) {
            const fetchPredictions = async () => {
                setLoading(true);
                const q = query(collection(db, "predictions"), where("userId", "==", user.uid));
                const querySnapshot = await getDocs(q);
                const userPredictions = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Prediction));

                // Sort predictions by creation date on the client-side to avoid needing a composite index.
                userPredictions.sort((a, b) => {
                    if (a.createdAt && b.createdAt) {
                        return b.createdAt.toMillis() - a.createdAt.toMillis();
                    }
                    return 0;
                });

                setPredictions(userPredictions);
                setLoading(false);
            }
            fetchPredictions();
        } else {
            setLoading(false);
        }
    }, [user, db]);

    const getPredictionStatus = (prediction: Prediction) => {
        const match = mockMatches.find(m => m.id === prediction.matchId);
        if (!match || match.status !== 'finished' || !match.result) {
            return <Badge variant="secondary">Upcoming</Badge>;
        }

        let outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';
        if (match.result.homeScore > match.result.awayScore) outcome = 'HOME_WIN';
        else if (match.result.homeScore < match.result.awayScore) outcome = 'AWAY_WIN';
        else outcome = 'DRAW';

        const isOutcomeCorrect = prediction.predictedOutcome === outcome;

        if (isOutcomeCorrect) {
             return <Badge variant="outline" className="text-green-400 border-green-400/50">
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Correct
                </Badge>
        } else {
            return <Badge variant="outline" className="text-red-400 border-red-400/50">
                  <XCircle className="mr-2 h-4 w-4" />
                  Incorrect
                </Badge>
        }
    }
    
    const formatPrediction = (p: Prediction) => {
      const outcomeMap = {
        'HOME_WIN': `${p.match.homeTeamName} Win`,
        'AWAY_WIN': `${p.match.awayTeamName} Win`,
        'DRAW': 'Draw'
      }
      let result = outcomeMap[p.predictedOutcome] || 'N/A';
      if(p.predictedScore) {
        result += ` (${p.predictedScore.home}-${p.predictedScore.away})`
      }
      return result;
    }
    
    const getResult = (prediction: Prediction) => {
      const match = mockMatches.find(m => m.id === prediction.matchId);
      if (!match || match.status !== 'finished' || !match.result) {
        return '-';
      }
      return `${match.result.homeScore} - ${match.result.awayScore}`;
    }


  if (loading) {
    return <div className="flex justify-center items-center py-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
  }

  if (!user) {
    return <p className="text-center text-muted-foreground py-8">Please log in to see your predictions.</p>
  }
  
  if(predictions.length === 0) {
    return <p className="text-center text-muted-foreground py-8">You haven't made any predictions yet.</p>
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Match</TableHead>
          <TableHead>Your Prediction</TableHead>
          <TableHead>Result</TableHead>
          <TableHead className="text-right">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {predictions.map((prediction) => (
          <TableRow key={prediction.id}>
            <TableCell className="font-medium">
              {prediction.match.homeTeamName} vs {prediction.match.awayTeamName}
            </TableCell>
            <TableCell>{formatPrediction(prediction)}</TableCell>
            <TableCell>{getResult(prediction)}</TableCell>
            <TableCell className="text-right">
              {getPredictionStatus(prediction)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
