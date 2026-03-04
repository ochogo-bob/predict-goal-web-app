'use client';

import { useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';

export default function MatchAnalysisPage() {
  const params = useParams();
  const matchId = params.matchId as string;

  return (
    <div className="container py-8 space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><AlertCircle className="text-destructive" /> Page Under Construction</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">The match analysis page is being updated to support the new data service.</p>
          <p className="text-muted-foreground">Match ID: {matchId}</p>
           <Button asChild variant="link" className="mt-4 px-0">
            <Link href="/dashboard">Back to Dashboard</Link>
        </Button>
        </CardContent>
      </Card>
    </div>
  );
}
