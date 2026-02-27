import PredictionList from '@/components/predictions/prediction-list';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function PredictionsPage() {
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
                <p className="text-4xl font-bold">24</p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>Correct Predictions</CardTitle>
                <CardDescription>Outcomes & Scores</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-4xl font-bold">15</p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>Accuracy</CardTitle>
                <CardDescription>Overall win rate</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-4xl font-bold">62.5%</p>
            </CardContent>
        </Card>
      </div>
      
      <PredictionList />
    </div>
  );
}
