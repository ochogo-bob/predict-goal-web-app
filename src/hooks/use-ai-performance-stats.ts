import { useState, useEffect } from 'react';
import { collection, getDocs, type Firestore } from 'firebase/firestore';
import { footballService } from '@/lib/football-service';
import type { Match } from '@/lib/types';
import type { GenerateMatchInsightsOutput } from '@/ai/insights-schema';

export interface ValidatedInsight {
    insight: GenerateMatchInsightsOutput;
    match: Match;
    isCorrect: boolean | null;
    matchId: string;
}

export interface PerformanceStats {
    totalInsights: number;
    totalFinished: number;
    correct: number;
    overallAccuracy: number;
    byConfidence: {
        [level: string]: { total: number; correct: number; };
    };
    byLeague: {
        [league: string]: { total: number; correct: number; };
    };
}


export function useAiPerformanceStats(db: Firestore | null) {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState<PerformanceStats>({
        totalInsights: 0,
        totalFinished: 0,
        correct: 0,
        overallAccuracy: 0,
        byConfidence: { High: {total: 0, correct: 0}, Medium: {total: 0, correct: 0}, Low: {total: 0, correct: 0}},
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
                const matches = (await Promise.all(matchPromises)).filter((m): m is Match => m !== null);
                const matchesMap = new Map<string, Match>(matches.map(m => [m.id, m]));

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
                const confidenceStats: PerformanceStats['byConfidence'] = { High: {total: 0, correct: 0}, Medium: {total: 0, correct: 0}, Low: {total: 0, correct: 0}};
                const leagueStats: PerformanceStats['byLeague'] = {};

                for (const item of validated) {
                    if (item.isCorrect !== null) {
                        finishedCount++;
                        if (item.isCorrect) {
                            correctCount++;
                        }
                        // Confidence stats
                        const level = item.insight.confidenceLevel;
                        if (!confidenceStats[level]) confidenceStats[level] = { total: 0, correct: 0 };
                        confidenceStats[level].total++;
                        if (item.isCorrect) {
                            confidenceStats[level].correct++;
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
