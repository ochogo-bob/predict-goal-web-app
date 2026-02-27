'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle } from 'lucide-react';

// This is mock data. In a real app, you'd fetch this from Firestore.
const mockUserPredictions = [
  {
    id: 'pred-1',
    match: {
      homeTeam: 'Arsenal',
      awayTeam: 'Manchester United',
    },
    prediction: 'Arsenal Win (3-1)',
    result: '3-1',
    status: 'Correct',
  },
  {
    id: 'pred-2',
    match: {
      homeTeam: 'Manchester City',
      awayTeam: 'Liverpool',
    },
    prediction: 'Man City Win (2-1)',
    result: '2-2',
    status: 'Incorrect',
  },
  {
    id: 'pred-3',
    match: {
      homeTeam: 'Chelsea',
      awayTeam: 'Tottenham Hotspur',
    },
    prediction: 'Draw (1-1)',
    result: '-',
    status: 'Upcoming',
  },
];

export default function PredictionList() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Match</TableHead>
          <TableHead>Your Prediction</TableHead>
          <TableHead>Result</TableHead>
          <TableHead className="text-right">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {mockUserPredictions.map((prediction) => (
          <TableRow key={prediction.id}>
            <TableCell className="font-medium">
              {prediction.match.homeTeam} vs {prediction.match.awayTeam}
            </TableCell>
            <TableCell>{prediction.prediction}</TableCell>
            <TableCell>{prediction.result}</TableCell>
            <TableCell className="text-right">
              {prediction.status === 'Correct' && (
                <Badge variant="outline" className="text-green-400 border-green-400/50">
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Correct
                </Badge>
              )}
              {prediction.status === 'Incorrect' && (
                <Badge variant="outline" className="text-red-400 border-red-400/50">
                  <XCircle className="mr-2 h-4 w-4" />
                  Incorrect
                </Badge>
              )}
              {prediction.status === 'Upcoming' && (
                <Badge variant="secondary">Upcoming</Badge>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
