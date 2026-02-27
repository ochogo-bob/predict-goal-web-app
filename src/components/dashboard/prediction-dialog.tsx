'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { Match } from '@/lib/types';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { submitPrediction } from '@/lib/firebase-actions';
import { useFirebase } from '@/firebase/provider';

const predictionSchema = z.object({
  outcome: z.enum(['HOME_WIN', 'DRAW', 'AWAY_WIN'], {
    required_error: 'You need to select a predicted outcome.',
  }),
  homeScore: z.preprocess(
    (val) => (val === '' ? undefined : val),
    z.coerce.number().min(0).optional()
  ),
  awayScore: z.preprocess(
    (val) => (val === '' ? undefined : val),
    z.coerce.number().min(0).optional()
  ),
});

type PredictionDialogProps = {
  match: Match;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function PredictionDialog({ match, isOpen, onOpenChange }: PredictionDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const { db } = useFirebase();

  const form = useForm<z.infer<typeof predictionSchema>>({
    resolver: zodResolver(predictionSchema),
    defaultValues: {
      homeScore: undefined,
      awayScore: undefined,
    },
  });

  async function onSubmit(values: z.infer<typeof predictionSchema>) {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Not Logged In',
        description: 'You need to be logged in to make a prediction.',
      });
      return;
    }
    setIsLoading(true);
    try {
      await submitPrediction(db, user.uid, match, values);
      toast({
        title: 'Prediction Submitted!',
        description: `Your prediction for ${match.homeTeam.name} vs ${match.awayTeam.name} has been saved.`,
      });
      onOpenChange(false);
      form.reset();
    } catch (error) {
       toast({
        variant: 'destructive',
        title: 'Uh oh! Something went wrong.',
        description: 'Could not submit your prediction. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="font-headline">Make Your Prediction</DialogTitle>
          <DialogDescription>
            {match.homeTeam.name} vs {match.awayTeam.name}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <FormField
              control={form.control}
              name="outcome"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Predicted Outcome</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex flex-col space-y-1"
                    >
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="HOME_WIN" />
                        </FormControl>
                        <FormLabel className="font-normal">{match.homeTeam.name} Win</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="DRAW" />
                        </FormControl>
                        <FormLabel className="font-normal">Draw</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="AWAY_WIN" />
                        </FormControl>
                        <FormLabel className="font-normal">{match.awayTeam.name} Win</FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="space-y-2">
                <FormLabel>Predicted Score (Optional)</FormLabel>
                <div className="flex items-center gap-4">
                    <FormField
                    control={form.control}
                    name="homeScore"
                    render={({ field }) => (
                        <FormItem className="flex-1">
                            <FormControl>
                                <Input type="number" placeholder={match.homeTeam.name} {...field} value={field.value ?? ''} />
                            </FormControl>
                        </FormItem>
                    )}
                    />
                    <span className="font-bold">-</span>
                     <FormField
                    control={form.control}
                    name="awayScore"
                    render={({ field }) => (
                        <FormItem className="flex-1">
                            <FormControl>
                                <Input type="number" placeholder={match.awayTeam.name} {...field} value={field.value ?? ''} />
                            </FormControl>
                        </FormItem>
                    )}
                    />
                </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Prediction
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
