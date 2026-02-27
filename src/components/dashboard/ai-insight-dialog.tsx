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
import { Loader2, Bot } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getAIInsights } from '@/lib/actions';
import type { GenerateMatchInsightsOutput } from '@/ai/flows/generate-match-insights';
import { Badge } from '../ui/badge';
import ProbabilityChart from './probability-chart';

type AIInsightDialogProps = {
  match: Match;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function AIInsightDialog({ match, isOpen, onOpenChange }: AIInsightDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [insights, setInsights] = useState<GenerateMatchInsightsOutput | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && !insights) {
      const fetchInsights = async () => {
        setIsLoading(true);
        try {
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
  }, [isOpen, insights, match, onOpenChange, toast]);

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
            
            <div className="flex justify-between items-center bg-secondary/50 p-3 rounded-lg">
                <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Predicted Outcome</p>
                    <p className="font-bold text-lg font-headline">{insights.predictedOutcome}</p>
                </div>
                <div className="space-y-1 text-right">
                    <p className="text-sm text-muted-foreground">Confidence</p>
                    <Badge variant="outline" className={getConfidenceColor(insights.confidenceLevel)}>{insights.confidenceLevel}</Badge>
                </div>
            </div>

            <div>
              <h3 className="font-semibold font-headline mb-2">Key Insights</h3>
              <p className="text-sm text-muted-foreground bg-secondary/30 p-4 rounded-md border border-border">
                {insights.insights}
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
