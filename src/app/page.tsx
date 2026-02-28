import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight, BarChart, Bot, Trophy, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const features = [
  {
    icon: <Search className="w-8 h-8 text-accent" />,
    title: 'Deep Match Analysis',
    description: 'Go beyond the surface with detailed stats on team form, head-to-head history, and player availability.',
  },
  {
    icon: <Bot className="w-8 h-8 text-accent" />,
    title: 'AI-Graded Insights',
    description: 'Leverage AI to get match difficulty ratings, value bet highlights, and data-driven predictions.',
  },
  {
    icon: <BarChart className="w-8 h-8 text-accent" />,
    title: 'Visual Data Presentation',
    description: 'Understand team performance at a glance with form charts, probability bars, and key stat comparisons.',
  },
];

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4 sm:px-6 lg:px-8">
      <section className="w-full max-w-4xl py-20 md:py-32">
        <div className="container px-4 md:px-6">
          <div className="flex flex-col items-center space-y-6 text-center">
            <h1 className="text-4xl md:text-6xl font-headline font-bold tracking-tighter">
              <span className="text-accent">PredictGoal:</span> Professional Football Analysis
            </h1>
            <p className="max-w-[700px] text-muted-foreground md:text-xl">
              Elevate your football knowledge with professional-grade analytics and AI-powered insights. Make smarter predictions, backed by data.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button asChild size="lg" className="font-semibold">
                <Link href="/dashboard">
                  Analyze Matches <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary" className="font-semibold">
                <Link href="/signup">Sign Up for Free</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full max-w-6xl py-20 md:py-24">
        <div className="container px-4 md:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title} className="text-left bg-card/50 border-border/50 backdrop-blur-sm">
                <CardHeader className="flex flex-row items-center gap-4">
                  {feature.icon}
                  <CardTitle className="font-headline text-xl">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
