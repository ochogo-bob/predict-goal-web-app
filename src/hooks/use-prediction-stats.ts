import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, type Timestamp, type Firestore } from 'firebase/firestore';
// import { getMatches } from '@/lib/data'; // Deprecated
import { footballService, Match } from '@/lib/football-service';
import type { AppUser } from '@/lib/types';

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

// NOTE: This hook is currently not fully functional as it depends on matching predictions
// with match results from the new footballService, which has a different data structure.
// It is preserved to avoid breaking the UI completely but needs further refactoring.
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
          const predictionSnapshot = await getDocs(query(collection(db, 'predictions'), where('userId', '==', user.uid)));
          const userPredictions = predictionSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Prediction));
          userPredictions.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
          setPredictions(userPredictions);
          setStats(prev => ({ ...prev, total: userPredictions.length }));
          // Match fetching and stat calculation is disabled for now.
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
