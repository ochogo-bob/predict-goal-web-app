import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, type Timestamp, type Firestore } from 'firebase/firestore';
import { getMatches } from '@/lib/data';
import type { Match, AppUser } from '@/lib/types';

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

interface PredictionStats {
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

export function usePredictionStats(user: AppUser | null, db: Firestore | null) {
  const [stats, setStats] = useState<PredictionStats>({ total: 0, correct: 0, finishedCount: 0, accuracy: 0, exactScoresPredicted: 0, exactScoresCorrect: 0, exactScoreAccuracy: 0, outcomeCounts: { homeWin: 0, draw: 0, awayWin: 0 } });
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

   useEffect(() => {
    if (user && db) {
      const fetchPredictionData = async () => {
        setLoading(true);
        
        try {
          // Fetch both matches and predictions concurrently
          const [matchResponse, predictionSnapshot] = await Promise.all([
            getMatches(), // Fetch all available matches for evaluation
            getDocs(query(collection(db, 'predictions'), where('userId', '==', user.uid)))
          ]);
          
          const fetchedMatches = matchResponse.matches;
          setMatches(fetchedMatches);
          
          const userPredictions = predictionSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Prediction));
          userPredictions.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
          setPredictions(userPredictions);

          // Calculate stats once all data is present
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

  return { stats, predictions, matches, loading };
}
