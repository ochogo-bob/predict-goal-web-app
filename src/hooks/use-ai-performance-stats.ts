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


const transformServiceMatchToUIMatch = (serviceMatch: ServiceMatch, index: number = 0): UIMatch => {
  const fallbackLogo = { id: 'placeholder', imageUrl: 'https://placehold.co/40x40', imageHint: 'logo' };

  const homeLogoData = PlaceHolderImages.find(p => serviceMatch.homeTeam.includes(p.description)) || PlaceHolderImages[index % PlaceHolderImages.length] || fallbackLogo;
  const awayLogoData = PlaceHolderImages.find(p => serviceMatch.awayTeam.includes(p.description)) || PlaceHolderImages[(index + 1) % PlaceHolderImages.length] || fallbackLogo;

  const homeTeam: Team = {
    name: serviceMatch.homeTeam,
    logo: { id: homeLogoData.id, url: homeLogoData.imageUrl, hint: homeLogoData.imageHint }
  };

  const awayTeam: Team = {
    name: serviceMatch.awayTeam,
    logo: { id: awayLogoData.id, url: awayLogoData.imageUrl, hint: awayLogoData.imageHint }
  };

  let status: 'upcoming' | 'finished' | 'live' = 'upcoming';
  const rawStatus = serviceMatch.status || '';
  const lowerCaseStatus = rawStatus.toLowerCase().trim().replace(/_/g, ' ');
  const elapsedString = String(serviceMatch.elapsed || '').toLowerCase().trim();

  if (serviceMatch.source === 'football-data') {
      const fdStatus = (rawStatus || '').toUpperCase();
      const hasFullTimeScore = serviceMatch.homeScore !== undefined && serviceMatch.homeScore !== null;

      if (fdStatus === 'FINISHED' || hasFullTimeScore) {
          status = 'finished';
      } else if (['IN_PLAY', 'LIVE', 'PAUSED'].includes(fdStatus)) {
          status = 'live';
      } else { // TIMED, SCHEDULED, POSTPONED etc.
          status = 'upcoming';
      }
  } else { // Logic for other APIs like TheSportsDB, ESPN
      const finishedKeywords = ['match finished', 'ft', 'full time', 'finished', 'match completed', 'terminé', 'finalizado', 'aet', 'match ended', 'ft-et', 'aet-ft', 'final'];
      const liveKeywords = ['live', 'in play', '1h', '2h', 'ht', 'et', 'bt', 'p', 'susp', 'int', '1st half', '2nd half', 'first half', 'second half', 'in progress', 'playing', 'half time'];

      if (finishedKeywords.some(keyword => lowerCaseStatus.includes(keyword)) || elapsedString === 'ft' || elapsedString === 'full time') {
          status = 'finished';
      } else if (liveKeywords.some(keyword => lowerCaseStatus.includes(keyword)) || (serviceMatch.elapsed && !isNaN(Number(serviceMatch.elapsed)) && Number(serviceMatch.elapsed) > 0)) {
          status = 'live';
      }
  }

  const displayElapsed = !isNaN(Number(serviceMatch.elapsed)) ? Number(serviceMatch.elapsed) : undefined;
  
  return {
    id: serviceMatch.id,
    source: serviceMatch.source,
    homeTeam,
    awayTeam,
    date: serviceMatch.date,
    status,
    rawStatus,
    elapsed: displayElapsed,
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

                // 2. Fetch all corresponding matches from the live API
                const matchPromises = allInsights.map(i => footballService.getMatchById(i.matchId));
                const serviceMatches = await Promise.all(matchPromises);
                const matchesMap = new Map<string, UIMatch>();
                serviceMatches.forEach((m, i) => {
                    if (m) {
                        matchesMap.set(m.id, transformServiceMatchToUIMatch(m, i));
                    }
                });

                // 3. Validate and combine data, with fallback for missing matches
                const validated: ValidatedInsight[] = [];
                for (const { matchId, insight } of allInsights) {
                    let match = matchesMap.get(matchId);
                    
                    // Fallback: If live API fails, construct a partial match from cached insight data
                    if (!match && insight.homeTeamName && insight.awayTeamName && insight.matchDate) {
                        const fallbackLogo = PlaceHolderImages[0] || { id: 'placeholder', imageUrl: 'https://placehold.co/40x40', imageHint: 'logo' };
                        match = {
                            id: matchId,
                            source: 'cached-insight',
                            homeTeam: { name: insight.homeTeamName, logo: fallbackLogo },
                            awayTeam: { name: insight.awayTeamName, logo: fallbackLogo },
                            date: insight.matchDate,
                            status: 'unknown',
                            rawStatus: 'Unknown',
                            result: undefined,
                            league: 'Unknown',
                        };
                    }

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
