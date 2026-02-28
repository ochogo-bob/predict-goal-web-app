'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Match } from '@/lib/types';
import { useState, useEffect } from 'react';
import { Loader2, Bot, BrainCircuit } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getAIInsights } from '@/lib/actions';
import { GenerateMatchInsightsOutput } from '@/ai/insights-schema';
import { Badge } from '../ui/badge';
import ProbabilityChart from './probability-chart';
import { useFirebase } from '@/firebase/provider';
import { getCachedInsight, cacheInsight } from '@/lib/firebase-actions';
import { ScrollArea } from '../ui/scroll-area';

type AIInsightDialogProps = {
  match: Match;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function AIInsightDialog({ match, isOpen, onOpenChange }: AIInsightDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [insights, setInsights] = useState<GenerateMatchInsightsOutput | null>(null);
  const { toast } = useToast();
  const { db } = useFirebase();

  useEffect(() => {
    if (isOpen && !insights && db) {
      const fetchInsights = async () => {
        setIsLoading(true);
        try {
          // 1. Check for cached insights first
          const cached = await getCachedInsight(db, match.id);
          if (cached) {
            setInsights(cached);
            setIsLoading(false);
            return;
          }

          // 2. If not cached, generate new insights
          const result = await getAIInsights({
            homeTeamName: match.homeTeam.name,
            awayTeamName: match.awayTeam.name,
            matchDate: new Date(match.date).toISOString().split('T')[0],
            homeTeamForm: match.homeTeamForm,
            awayTeamForm: match.awayTeamForm,
            headToHeadRecords: match.headToHead,
            historicalMatchData: match.historicalData,
          });
          setInsights(result);

          // 3. Cache the newly generated insights
          await cacheInsight(db, match.id, result);

        } catch (error) {
          toast({
            variant: 'destructive',
            title: 'Error fetching AI Insights',
            description: 'Could not generate insights for this match. Please try again later.',
          });
          onOpenChange(false);
        } finally {
          setIsLoading(false);
        }
      };
      fetchInsights();
    }
  }, [isOpen, insights, match, onOpenChange, toast, db]);

  const getConfidenceColor = (level: 'High' | 'Medium' | 'Low') => {
    switch (level) {
      case 'High': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'Medium': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'Low': return 'bg-red-500/20 text-red-400 border-red-500/30';
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-headline flex items-center gap-2">
            <Bot className="w-6 h-6 text-accent" />
            AI Match Analysis
          </DialogTitle>
          <DialogDescription>
            {match.homeTeam.name} vs {match.awayTeam.name}
          </DialogDescription>
        </DialogHeader>
        {isLoading && (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="ml-4 text-muted-foreground">Generating insights...</p>
          </div>
        )}
        {insights && (
          <ScrollArea className="max-h-[60vh] -mr-6 pr-6">
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold font-headline mb-2">Outcome Probability</h3>
                <div className="h-48">
                  <ProbabilityChart
                    homeWin={insights.homeWinProbability}
                    draw={insights.drawProbability}
                    awayWin={insights.awayWinProbability}
                    homeTeamName={match.homeTeam.name}
                    awayTeamName={match.awayTeam.name}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col space-y-2 bg-secondary/50 p-3 rounded-lg">
                      <p className="text-sm text-muted-foreground">Predicted Outcome</p>
                      <p className="font-bold text-lg font-headline">{insights.predictedOutcome}</p>
                  </div>
                   <div className="flex flex-col space-y-2 bg-secondary/50 p-3 rounded-lg text-right">
                      <p className="text-sm text-muted-foreground">Confidence</p>
                       <div className="flex justify-end">
                        <Badge variant="outline" className={getConfidenceColor(insights.confidenceLevel)}>{insights.confidenceLevel}</Badge>
                       </div>
                  </div>
              </div>
                
              {insights.difficultyScore && (
                 <div className="flex justify-between items-center bg-secondary/50 p-3 rounded-lg">
                    <div className="flex items-center gap-2">
                        <BrainCircuit className="w-5 h-5 text-muted-foreground" />
                        <p className="text-sm font-medium">Prediction Difficulty</p>
                    </div>
                    <p className="font-bold text-lg font-headline">{insights.difficultyScore} / 10</p>
                </div>
              )}
                
              {insights.valueBet && (
                <div className="bg-accent/10 border border-accent/20 p-3 rounded-lg">
                    <p className="text-sm font-bold text-accent-foreground mb-1">Value Bet</p>
                    <p className="text-xs text-accent-foreground/80">{insights.valueBet}</p>
                </div>
              )}

              <div>
                <h3 className="font-semibold font-headline mb-2">Key Insights</h3>
                <p className="text-sm text-muted-foreground bg-secondary/30 p-4 rounded-md border border-border">
                  {insights.insights}
                </p>
              </div>
            </div>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}

    