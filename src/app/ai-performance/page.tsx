'use client';

import { useFirebase } from "@/firebase/provider";
import { useAiPerformanceStats, ValidatedInsight } from "@/hooks/use-ai-performance-stats";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, CheckCircle2, XCircle, Home } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

function PerformanceStats() {
    const { db } = useFirebase();
    const { loading, stats, validatedInsights } = useAiPerformanceStats(db);

    if (loading) {
        return (
            <div className="flex h-64 w-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    const confidenceData = Object.entries(stats.byConfidence).map(([bracket, data]) => ({
        bracket,
        accuracy: data.total > 0 ? (data.correct / data.total) * 100 : 0,
        count: data.total,
    })).sort((a, b) => {
        const aLower = parseInt(a.bracket.split('-')[0]);
        const bLower = parseInt(b.bracket.split('-')[0]);
        return aLower - bLower;
    });

    const highestConfidenceBracket = [...confidenceData].sort((a,b) => b.accuracy - a.accuracy)[0];

    const leagueData = Object.entries(stats.byLeague).map(([league, data]) => ({
        league,
        accuracy: data.total > 0 ? (data.correct / data.total) * 100 : 0,
        count: data.total,
    })).sort((a, b) => b.count - a.count).slice(0, 10);


    return (
        <div className="space-y-8">
             <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Overall Accuracy</CardTitle>
                        <CardDescription>All time verified predictions</CardDescription>
                    </CardHeader>
                    <CardContent className="flex items-center gap-4">
                        <div className="relative h-24 w-24">
                             <svg className="h-full w-full" viewBox="0 0 36 36">
                                <path
                                    d="M18 2.0845
                                    a 15.9155 15.9155 0 0 1 0 31.831
                                    a 15.9155 15.9155 0 0 1 0 -31.831"
                                    fill="none"
                                    stroke="hsl(var(--secondary))"
                                    strokeWidth="3"
                                />
                                <path
                                    d="M18 2.0845
                                    a 15.9155 15.9155 0 0 1 0 31.831
                                    a 15.9155 15.9155 0 0 1 0 -31.831"
                                    fill="none"
                                    stroke="hsl(var(--primary))"
                                    strokeWidth="3"
                                    strokeDasharray={`${stats.overallAccuracy}, 100`}
                                />
                            </svg>
                             <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-3xl font-bold">{stats.overallAccuracy.toFixed(1)}%</span>
                            </div>
                        </div>
                        <div className="text-sm text-muted-foreground">
                            <p><span className="font-bold text-foreground">{stats.correct}</span> correct</p>
                            <p>out of <span className="font-bold text-foreground">{stats.totalFinished}</span> finished</p>
                        </div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Total Insights</CardTitle>
                        <CardDescription>Number of matches analyzed</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-5xl font-bold">{stats.totalInsights}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Home Win Baseline</CardTitle>
                        <CardDescription>Accuracy if "Home Win" was always chosen</CardDescription>
                    </CardHeader>
                    <CardContent className="flex items-center gap-4">
                        <Home className="w-10 h-10 text-muted-foreground" />
                        <p className="text-4xl font-bold">{stats.homeWinBenchmarkAccuracy.toFixed(1)}%</p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Highest Accuracy</CardTitle>
                        <CardDescription>Best performing prediction bracket</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold">{highestConfidenceBracket?.bracket || 'N/A'}</p>
                        <p className="text-muted-foreground">{highestConfidenceBracket?.accuracy.toFixed(1)}% accuracy over {highestConfidenceBracket?.count} predictions</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-8 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Confidence vs. Accuracy</CardTitle>
                        <CardDescription>Is the AI's confidence level reliable?</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {confidenceData.map(item => (
                                <div key={item.bracket}>
                                    <div className="flex justify-between mb-1">
                                        <span className="text-sm font-medium">Confidence: {item.bracket}</span>
                                        <span className="text-sm text-muted-foreground">{item.accuracy.toFixed(1)}% ({item.count})</span>
                                    </div>
                                    <Progress value={item.accuracy} />
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Top Leagues by Accuracy</CardTitle>
                        <CardDescription>Where the AI performs best (Top 10)</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>League</TableHead>
                                    <TableHead className="text-right">Accuracy</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {leagueData.map(item => (
                                    <TableRow key={item.league}>
                                        <TableCell className="font-medium">{item.league}</TableCell>
                                        <TableCell className="text-right">{item.accuracy.toFixed(1)}% ({item.count})</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Recent Validations</CardTitle>
                    <CardDescription>A look at the latest AI predictions vs. actual results.</CardDescription>
                </CardHeader>
                <CardContent>
                    <RecentValidationsTable insights={validatedInsights.slice(0, 10)} />
                </CardContent>
            </Card>

        </div>
    );
}

function RecentValidationsTable({ insights }: { insights: ValidatedInsight[] }) {
    
    const getResultIcon = (isCorrect: boolean | null) => {
        if (isCorrect === null) return <Badge variant="secondary">Pending</Badge>;
        if (isCorrect) return <Badge variant="outline" className="text-green-500 border-green-500/50"><CheckCircle2 className="mr-2" /> Correct</Badge>;
        return <Badge variant="outline" className="text-red-500 border-red-500/50"><XCircle className="mr-2" /> Incorrect</Badge>;
    }

    const getFinalScore = (insight: ValidatedInsight) => {
        if (insight.match.status !== 'finished' || !insight.match.result) return 'N/A';
        return `${insight.match.result.homeScore} - ${insight.match.result.awayScore}`;
    }

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Match</TableHead>
                    <TableHead>AI Prediction</TableHead>
                    <TableHead>Final Score</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Result</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {insights.map(item => (
                    <TableRow key={item.matchId}>
                        <TableCell className="font-medium">{item.match.homeTeam.name} vs {item.match.awayTeam.name}</TableCell>
                        <TableCell>
                            <div className="flex flex-col">
                                <span>{item.insight.predictedOutcome}</span>
                                <span className="text-xs text-muted-foreground">{item.insight.confidenceLevel} Confidence</span>
                            </div>
                        </TableCell>
                        <TableCell className="font-mono">{getFinalScore(item)}</TableCell>
                        <TableCell>{format(new Date(item.match.date), 'MMM d, yyyy')}</TableCell>
                        <TableCell className="text-right">{getResultIcon(item.isCorrect)}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )
}


export default function AiPerformancePage() {
    return (
        <div className="container py-8 space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">AI Performance Dashboard</h1>
                <p className="text-muted-foreground">
                    An overview of how our AI predictions are performing against real-world results.
                </p>
            </div>
            <PerformanceStats />
        </div>
    )
}
