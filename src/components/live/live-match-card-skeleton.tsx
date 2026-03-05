import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function LiveMatchCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-5 w-16" />
        </div>
      </CardHeader>
      <CardContent className="space-y-4 text-center">
        <div className="flex justify-around items-center">
            <div className="flex flex-col items-center gap-2 w-1/3">
                <Skeleton className="h-14 w-14 rounded-full" />
                <Skeleton className="h-5 w-full" />
            </div>
            <div className="w-1/3">
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="flex flex-col items-center gap-2 w-1/3">
                <Skeleton className="h-14 w-14 rounded-full" />
                <Skeleton className="h-5 w-full" />
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
