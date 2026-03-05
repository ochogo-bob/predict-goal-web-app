
'use client';

import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function MatchCardSkeleton() {
  return (
    <Card className="h-[280px]">
      <CardHeader>
        <div className="flex justify-between items-center">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-4 w-1/4" />
        </div>
      </CardHeader>
      <CardContent className="flex-grow space-y-4">
        <div className="flex justify-around items-center">
            <div className="flex flex-col items-center gap-2 w-1/3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <Skeleton className="h-4 w-full" />
            </div>
            <Skeleton className="h-6 w-1/4" />
            <div className="flex flex-col items-center gap-2 w-1/3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <Skeleton className="h-4 w-full" />
            </div>
        </div>
         <div className="flex flex-col items-center space-y-2 pt-4">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
        </div>
      </CardContent>
      <CardFooter className="flex justify-between gap-2">
        <Skeleton className="h-10 w-full" />
      </CardFooter>
    </Card>
  );
}

    