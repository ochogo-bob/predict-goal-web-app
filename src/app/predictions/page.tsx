'use client';
import PredictionList from '@/components/predictions/prediction-list';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { useFirebase } from '@/firebase/provider';
import { Loader2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { usePredictionStats } from '@/hooks/use-prediction-stats';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--muted-foreground))', 'hsl(var(--accent))'];

export default function PredictionsPage() {
  const { user } = useAuth();
  const { db } = useFirebase();
  const { stats, predictions, matches, loading } = usePredictionStats(user, db);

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
