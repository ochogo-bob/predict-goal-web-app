'use client'

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartTooltipContent } from '@/components/ui/chart';

type ProbabilityChartProps = {
    homeWin: number;
    draw: number;
    awayWin: number;
    homeTeamName: string;
    awayTeamName: string;
};

export default function ProbabilityChart({ homeWin, draw, awayWin, homeTeamName, awayTeamName }: ProbabilityChartProps) {
    const data = [
        { name: homeTeamName, probability: homeWin, fill: 'var(--color-home)' },
        { name: 'Draw', probability: draw, fill: 'var(--color-draw)' },
        { name: awayTeamName, probability: awayWin, fill: 'var(--color-away)' },
    ];

    const chartConfig = {
        probability: {
            label: "Probability",
        },
        home: {
            label: homeTeamName,
            color: "hsl(var(--primary))",
        },
        draw: {
            label: "Draw",
            color: "hsl(var(--muted-foreground))",
        },
        away: {
            label: awayTeamName,
            color: "hsl(var(--accent))",
        }
    }

    return (
        <ResponsiveContainer width="100%" height="100%">
            <style>{`
                :root {
                    --color-home: ${chartConfig.home.color};
                    --color-draw: ${chartConfig.draw.color};
                    --color-away: ${chartConfig.away.color};
                }
            `}</style>
            <BarChart data={data} margin={{ top: 20, right: 20, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border) / 0.5)" />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}%`} />
                <Tooltip
                    cursor={{ fill: 'hsl(var(--secondary))' }}
                    content={<ChartTooltipContent formatter={(value) => `${value}%`} />}
                />
                <Bar dataKey="probability" radius={[4, 4, 0, 0]} />
            </BarChart>
        </ResponsiveContainer>
    );
}
