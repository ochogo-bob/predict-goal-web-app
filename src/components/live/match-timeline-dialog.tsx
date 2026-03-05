'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Match } from '@/lib/types';
import { footballService } from '@/lib/football-service';
import { useState, useEffect, useCallback } from 'react';
import { Loader2, Futbol, Replace } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

type TimelineEvent = {
    idEvent: string;
    strEvent: string;
    strPlayer: string;
    intMinute: string;
    strAssist: string | null;
    strEventType: string;
    strComment: string | null;
}

type MatchTimelineDialogProps = {
  match: Match;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
};

const EventIcon = ({ eventType }: { eventType: string }) => {
    if (eventType.includes('Goal')) {
        return <Futbol className="w-5 h-5 text-green-500" />;
    }
    if (eventType.toLowerCase().includes('sub')) {
        return <Replace className="w-5 h-5 text-blue-500" />;
    }
    if (eventType.toLowerCase().includes('yellow')) {
        return <div className="w-4 h-5 bg-yellow-400 border border-yellow-500 rounded-sm" />;
    }
     if (eventType.toLowerCase().includes('red')) {
        return <div className="w-4 h-5 bg-red-500 border border-red-600 rounded-sm" />;
    }
    return null;
}

export default function MatchTimelineDialog({ match, isOpen, onOpenChange }: MatchTimelineDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const POLLING_INTERVAL = 60 * 1000; // 60 seconds

  const fetchTimeline = useCallback(async () => {
    if (!match.id) return;
    setIsLoading(true);
    try {
      const data = await footballService.fetchFromAPI(`v2/json/lookuptimeline.php?id=${match.id}`, 'thesportsdb');
      if (data && data.events) {
          // The API sometimes returns events out of order
          const sortedEvents = data.events.sort((a: TimelineEvent, b: TimelineEvent) => parseInt(a.intMinute) - parseInt(b.intMinute));
          setTimeline(sortedEvents);
      } else {
          setTimeline([]);
      }
    } catch (error) {
      console.error('Error fetching timeline:', error);
      setTimeline([]);
    } finally {
      setIsLoading(false);
    }
  }, [match.id]);

  useEffect(() => {
    if (isOpen) {
      fetchTimeline();

      // Only set up polling for live matches
      if (match.status === 'live') {
        const intervalId = setInterval(fetchTimeline, POLLING_INTERVAL);
        return () => clearInterval(intervalId);
      }
    }
  }, [isOpen, fetchTimeline, match.status]);


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-headline">Match Timeline</DialogTitle>
          <DialogDescription>
            {match.homeTeam.name} vs {match.awayTeam.name}
          </DialogDescription>
        </DialogHeader>
        {isLoading && timeline.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <ScrollArea className="max-h-[60vh] -mr-6 pr-6">
            {timeline.length > 0 ? (
                <div className="relative pl-6">
                     {/* Timeline line */}
                    <div className="absolute left-8 top-0 h-full w-0.5 bg-border -z-10"></div>
                    <div className="space-y-8">
                    {timeline.map((event) => (
                        <div key={event.idEvent} className="relative flex items-start gap-4">
                            <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-secondary">
                                <span className="text-xs font-bold">{event.intMinute}'</span>
                            </div>
                             <div className="flex items-center gap-3 pl-10">
                                <div className="flex-shrink-0">
                                    <EventIcon eventType={event.strEventType} />
                                </div>
                                <div className="flex-grow">
                                    <p className="font-semibold text-sm">{event.strPlayer}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {event.strEventType}
                                        {event.strAssist && ` (Assist: ${event.strAssist})`}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                    </div>
                </div>
            ) : (
                 <div className="flex items-center justify-center h-48 text-muted-foreground">
                    <p>No timeline events available for this match.</p>
                </div>
            )}
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}
