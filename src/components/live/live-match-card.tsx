'use client';

import { Match } from '@/lib/types';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import Image from 'next/image';
import { Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTeamLogo } from '@/components/dashboard/match-card';
import MatchTimelineDialog from './match-timeline-dialog';
import { useState } from 'react';

type LiveMatchCardProps = {
  match: Match;
  isRecentUpdate: boolean;
};

export default function LiveMatchCard({ match, isRecentUpdate }: LiveMatchCardProps) {
  const homeLogo = useTeamLogo(match.homeTeam);
  const awayLogo = useTeamLogo(match.awayTeam);
  const [isTimelineOpen, setTimelineOpen] = useState(false);

  const scoreAnimation = isRecentUpdate ? 'animate-flash' : '';

  return (
    <>
      <Card
        className="border-l-4 border-red-500 relative overflow-hidden cursor-pointer transition-all hover:shadow-lg hover:shadow-primary/10 hover:-translate-y-1"
        onClick={() => setTimelineOpen(true)}
      >
        <style jsx>{`
            @keyframes flash-score {
                0%, 100% { 
                    color: inherit;
                    transform: scale(1);
                }
                50% { 
                    color: #4ade80; /* Tailwind's green-400 */
                    transform: scale(1.1);
                }
            }
            .animate-flash {
                animation: flash-score 1.5s ease-out;
            }
        `}</style>
        <CardHeader>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
                 <div className="flex items-center gap-2">
                   <Trophy className="w-3 h-3" />
                   <span className="truncate max-w-[150px]">{match.league}</span>
                 </div>
                 <div className="flex items-center gap-2 text-red-500 font-bold">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                    </span>
                    LIVE {match.elapsed && `${match.elapsed}'`}
                 </div>
            </div>
        </CardHeader>
        <CardContent className="flex-grow space-y-4 text-center">
            <div className="flex justify-around items-center">
                 <div className="flex flex-col items-center gap-2 w-1/3">
                    <Image src={homeLogo} alt={match.homeTeam.name} width={56} height={56} className="rounded-full bg-secondary object-contain p-1" />
                    <span className="font-semibold font-headline text-base text-center truncate w-full">{match.homeTeam.name}</span>
                </div>
                <div className={cn("text-4xl font-bold font-headline w-1/3", scoreAnimation)}>
                    {match.result ? `${match.result.homeScore} - ${match.result.awayScore}` : 'vs'}
                </div>
                <div className="flex flex-col items-center gap-2 w-1/3">
                    <Image src={awayLogo} alt={match.awayTeam.name} width={56} height={56} className="rounded-full bg-secondary object-contain p-1" />
                    <span className="font-semibold font-headline text-base text-center truncate w-full">{match.awayTeam.name}</span>
                </div>
            </div>
        </CardContent>
      </Card>
      <MatchTimelineDialog
        match={match}
        isOpen={isTimelineOpen}
        onOpenChange={setTimelineOpen}
      />
    </>
  );
}
