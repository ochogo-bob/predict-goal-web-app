'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, type Firestore } from 'firebase/firestore';
import { footballService } from '@/lib/football-service';
import type { Match as UIMatch, Team } from '@/lib/types';
import type { Match as ServiceMatch } from '@/lib/football-service';
import type { GenerateMatchInsightsOutput } from '@/ai/insights-schema';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export interface ValidatedInsight {
    insight: GenerateMatchInsightsOutput;
    match: UIMatch;
    isCorrect: boolean | null;
    matchId: string;
}

export interface PerformanceStats {
    totalInsights: number;
    totalFinished: number;
    correct: number;
    overallAccuracy: number;
    homeWinBenchmarkAccuracy: number; 
    byConfidence: {
        // Key is now a bracket, e.g., "70-80%"
        [bracket: string]: { total: number; correct: number; };
    };
    byLeague: {
        [league: string]: { total: number; correct: number; };
    };
}


const transformServiceMatchToUIMatch = (serviceMatch: ServiceMatch): UIMatch => {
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
  if (serviceMatch.status?.toLowerCase().includes('finished')) {
      status = 'finished';
  } else if (serviceMatch.status?.toLowerCase().includes('live')) {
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


export function useAiPerformanceStats(db: Firestore | null) {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState<PerformanceStats>({
        totalInsights: 0,
        totalFinished: 0,
        correct: 0,
        overallAccuracy: 0,
        homeWinBenchmarkAccuracy: 0,
        byConfidence: {},
        byLeague: {},
    });
    const [validatedInsights, setValidatedInsights] = useState<ValidatedInsight[]>([]);
    
    useEffect(() => {
        if (!db) {
            setLoading(false);
            return;
        }

        const fetchStats = async () => {
            setLoading(true);
            try {
                // 1. Fetch all cached insights
                const insightsSnapshot = await getDocs(collection(db, 'match_insights'));
                const allInsights = insightsSnapshot.docs.map(doc => ({
                    matchId: doc.id,
                    insight: doc.data() as GenerateMatchInsightsOutput
                }));

                // 2. Fetch all corresponding matches
                const matchPromises = allInsights.map(i => footballService.getMatchById(i.matchId));
                const serviceMatches = (await Promise.all(matchPromises)).filter((m): m is ServiceMatch => m !== null);
                const matchesMap = new Map<string, UIMatch>(serviceMatches.map(m => [m.id, transformServiceMatchToUIMatch(m)]));

                // 3. Validate and combine data
                const validated: ValidatedInsight[] = [];
                for (const { matchId, insight } of allInsights) {
                    const match = matchesMap.get(matchId);
                    if (match) {
                        let isCorrect: boolean | null = null;
                        if (match.status === 'finished' && match.result && match.result.homeScore !== undefined && match.result.awayScore !== undefined) {
                            let actualOutcome: string;
                            if (match.result.homeScore > match.result.awayScore) {
                                actualOutcome = 'Home Win';
                            } else if (match.result.awayScore > match.result.homeScore) {
                                actualOutcome = 'Away Win';
                            } else {
                                actualOutcome = 'Draw';
                            }
                            isCorrect = insight.predictedOutcome === actualOutcome;
                        }
                        validated.push({ insight, match, isCorrect, matchId });
                    }
                }
                
                validated.sort((a, b) => new Date(b.match.date).getTime() - new Date(a.match.date).getTime());
                setValidatedInsights(validated);

                // 4. Calculate aggregate stats
                let correctCount = 0;
                let finishedCount = 0;
                let homeWinBenchmarkCorrect = 0;
                const confidenceStats: PerformanceStats['byConfidence'] = {};
                const leagueStats: PerformanceStats['byLeague'] = {};

                for (const item of validated) {
                    if (item.isCorrect !== null) {
                        finishedCount++;
                        if (item.isCorrect) {
                            correctCount++;
                        }
                        
                        // Home win benchmark
                        if (item.match.result && item.match.result.homeScore > item.match.result.awayScore) {
                            homeWinBenchmarkCorrect++;
                        }

                        // Confidence stats by numerical bracket
                        let numericalConfidence = 0;
                        if (item.insight.predictedOutcome === 'Home Win') {
                            numericalConfidence = item.insight.homeWinProbability;
                        } else if (item.insight.predictedOutcome === 'Away Win') {
                            numericalConfidence = item.insight.awayWinProbability;
                        } else {
                            numericalConfidence = item.insight.drawProbability;
                        }

                        const bracket = Math.floor(numericalConfidence / 10);
                        const bracketKey = `${bracket * 10}-${bracket * 10 + 10}%`;

                        if (!confidenceStats[bracketKey]) confidenceStats[bracketKey] = { total: 0, correct: 0 };
                        confidenceStats[bracketKey].total++;
                        if (item.isCorrect) {
                            confidenceStats[bracketKey].correct++;
                        }

                        // League stats
                        const league = item.match.league || 'Unknown';
                        if (!leagueStats[league]) leagueStats[league] = { total: 0, correct: 0 };
                        leagueStats[league].total++;
                        if (item.isCorrect) {
                           leagueStats[league].correct++;
                        }
                    }
                }

                setStats({
                    totalInsights: allInsights.length,
                    totalFinished: finishedCount,
                    correct: correctCount,
                    overallAccuracy: finishedCount > 0 ? (correctCount / finishedCount) * 100 : 0,
                    homeWinBenchmarkAccuracy: finishedCount > 0 ? (homeWinBenchmarkCorrect / finishedCount) * 100 : 0,
                    byConfidence: confidenceStats,
                    byLeague: leagueStats,
                });

            } catch (error) {
                console.error("Error fetching AI performance stats:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, [db]);

    return { loading, stats, validatedInsights };
}
