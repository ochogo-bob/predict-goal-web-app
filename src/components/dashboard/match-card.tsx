'use client'

import { Match } from '@/lib/types';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, Swords, Bot, Pencil } from 'lucide-react';
import { format } from 'date-fns';
import { useState } from 'react';
import PredictionDialog from './prediction-dialog';
import AIInsightDialog from './ai-insight-dialog';

type MatchCardProps = {
  match: Match;
};

export default function MatchCard({ match }: MatchCardProps) {
  const [isPredictionDialogOpen, setPredictionDialogOpen] = useState(false);
  const [isInsightDialogOpen, setInsightDialogOpen] = useState(false);

  return (
    <>
      <Card className="flex flex-col justify-between transition-all hover:shadow-lg hover:shadow-primary/10 hover:-translate-y-1">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3 w-2/5">
              <Image src={match.homeTeam.logo.url} alt={match.homeTeam.name} width={40} height={40} data-ai-hint={match.homeTeam.logo.hint} className="rounded-full" />
              <span className="font-semibold font-headline truncate">{match.homeTeam.name}</span>
            </div>
            <div className="text-muted-foreground">
              <Swords />
            </div>
            <div className="flex items-center gap-3 w-2/5 justify-end">
              <span className="font-semibold font-headline text-right truncate">{match.awayTeam.name}</span>
              <Image src={match.awayTeam.logo.url} alt={match.awayTeam.name} width={40} height={40} data-ai-hint={match.awayTeam.logo.hint} className="rounded-full" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex-grow space-y-4">
          {match.status === 'finished' && match.result ? (
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Final Score</p>
              <p className="text-4xl font-bold font-headline">{match.result.homeScore} - {match.result.awayScore}</p>
            </div>
          ) : (
             <div className="flex flex-col items-center space-y-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span>{format(new Date(match.date), 'EEE, MMM d')}</span>
                </div>
                <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    <span>{format(new Date(match.date), 'p')}</span>
                </div>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex justify-between gap-2">
            <Button variant="secondary" className="w-full" onClick={() => setInsightDialogOpen(true)}>
                <Bot className="mr-2 h-4 w-4" />
                AI Insights
            </Button>
            {match.status === 'upcoming' && (
                <Button className="w-full" onClick={() => setPredictionDialogOpen(true)}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Predict
                </Button>
            )}
        </CardFooter>
      </Card>
      {match.status === 'upcoming' && (
        <PredictionDialog match={match} isOpen={isPredictionDialogOpen} onOpenChange={setPredictionDialogOpen} />
      )}
      <AIInsightDialog match={match} isOpen={isInsightDialogOpen} onOpenChange={setInsightDialogOpen} />
    </>
  );
}
