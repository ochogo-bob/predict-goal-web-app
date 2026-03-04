'use client';

import { useAuth } from '@/hooks/use-auth';
import { useFirebase } from '@/firebase/provider';
import { usePredictionStats } from '@/hooks/use-prediction-stats';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2 } from 'lucide-react';
import PredictionList from '@/components/predictions/prediction-list';

export default function ProfilePage() {
    const { user } = useAuth();
    const { db } = useFirebase();
    const { stats, predictions, matches, loading } = usePredictionStats(user, db);

    const getInitials = (email: string | null) => {
        if (!email) return 'U';
        return email.charAt(0).toUpperCase();
    };

    if (loading || !user) {
        return (
            <div className="flex h-[calc(100vh-4rem)] w-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    return (
        <div className="container py-8 space-y-8">
            <Card>
                <CardHeader>
                    <div className="flex items-center gap-4">
                        <Avatar className="h-20 w-20 border-2 border-primary">
                            <AvatarImage src={user.photoURL ?? ''} alt={user.displayName ?? 'User'} />
                            <AvatarFallback className="text-3xl">{getInitials(user.email)}</AvatarFallback>
                        </Avatar>
                        <div>
                            <h1 className="text-3xl font-headline font-bold">{user.displayName}</h1>
                            <p className="text-muted-foreground">{user.email}</p>
                        </div>
                    </div>
                </CardHeader>
            </Card>

            <div>
                <h2 className="text-2xl font-headline font-bold mb-4">Prediction Stats</h2>
                <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardHeader>
                            <CardTitle>Total Predictions</CardTitle>
                            <CardDescription>All time</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <p className="text-4xl font-bold">{stats.total}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Overall Accuracy</CardTitle>
                            <CardDescription>{stats.correct} / {stats.finishedCount} correct</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-4xl font-bold">{stats.accuracy.toFixed(1)}%</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Exact Score Accuracy</CardTitle>
                            <CardDescription>{stats.exactScoresCorrect} / {stats.exactScoresPredicted} correct</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-4xl font-bold">{stats.exactScoreAccuracy.toFixed(1)}%</p>
                        </CardContent>
                    </Card>
                </div>
            </div>

             <div>
                <h2 className="text-2xl font-headline font-bold mb-4">Recent Predictions</h2>
                 <Card>
                    <CardContent className="p-0">
                       <PredictionList predictions={predictions.slice(0, 10)} matches={matches} loading={loading} />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
