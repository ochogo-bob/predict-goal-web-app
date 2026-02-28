'use client';

import { useState } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Filter, X } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '../ui/badge';

export type CountryLeagueData = {
    name: string;
    leagues: {
        name: string;
        count: number;
    }[];
    matchCount: number;
}[];

type FilterProps = {
    data: CountryLeagueData;
    selectedLeagues: string[];
    onSelectedLeaguesChange: (leagues: string[]) => void;
};

function FilterContent({ data, selectedLeagues, onSelectedLeaguesChange }: FilterProps) {

    const handleLeagueChange = (leagueName: string, checked: boolean) => {
        if (checked) {
            onSelectedLeaguesChange([...selectedLeagues, leagueName]);
        } else {
            onSelectedLeaguesChange(selectedLeagues.filter(l => l !== leagueName));
        }
    };

    const isCountrySelected = (country: CountryLeagueData[0]) => {
        return country.leagues.every(l => selectedLeagues.includes(l.name));
    }

    const handleCountryChange = (country: CountryLeagueData[0], checked: boolean) => {
        const countryLeagues = country.leagues.map(l => l.name);
        if(checked) {
            const newSelection = [...new Set([...selectedLeagues, ...countryLeagues])];
            onSelectedLeaguesChange(newSelection);
        } else {
            onSelectedLeaguesChange(selectedLeagues.filter(l => !countryLeagues.includes(l)));
        }
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h4 className="font-semibold">Leagues by Country</h4>
                {selectedLeagues.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={() => onSelectedLeaguesChange([])}>
                        <X className="mr-2 h-4 w-4" /> Clear
                    </Button>
                )}
            </div>
            <ScrollArea className="h-[calc(100vh-18rem)] pr-4">
                <Accordion type="multiple" className="w-full">
                    {data.map((country) => (
                        <AccordionItem value={country.name} key={country.name}>
                            <AccordionTrigger className="text-base">
                                <div className="flex items-center justify-between w-full">
                                    <span>{country.name}</span>
                                    <Badge variant="secondary" className="mr-2">{country.matchCount}</Badge>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent>
                                <div className="space-y-3 pl-2">
                                     <div className="flex items-center space-x-2 p-2 rounded-md hover:bg-secondary/50">
                                        <Checkbox
                                            id={`country-${country.name}`}
                                            checked={isCountrySelected(country)}
                                            onCheckedChange={(checked) => handleCountryChange(country, !!checked)}
                                        />
                                        <label htmlFor={`country-${country.name}`} className="flex-1 font-semibold text-sm cursor-pointer">
                                            All Leagues in {country.name}
                                        </label>
                                    </div>
                                    {country.leagues.map(league => (
                                        <div key={league.name} className="flex items-center space-x-2 pl-4 p-1 rounded-md hover:bg-secondary/50">
                                            <Checkbox
                                                id={league.name}
                                                checked={selectedLeagues.includes(league.name)}
                                                onCheckedChange={(checked) => handleLeagueChange(league.name, !!checked)}
                                            />
                                            <label htmlFor={league.name} className="flex-1 text-sm text-muted-foreground cursor-pointer">
                                                {league.name}
                                            </label>
                                            <Badge variant="outline" className="text-xs">{league.count}</Badge>
                                        </div>
                                    ))}
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
            </ScrollArea>
        </div>
    )
}

export default function CountryLeagueFilter(props: FilterProps) {
    const isMobile = useIsMobile();
    const [open, setOpen] = useState(false);

    if (isMobile) {
        return (
            <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                    <Button variant="outline" className="w-full justify-start">
                        <Filter className="mr-2 h-4 w-4" />
                        Filter by Country/League...
                        {props.selectedLeagues.length > 0 && (
                            <Badge className="ml-auto">{props.selectedLeagues.length}</Badge>
                        )}
                    </Button>
                </SheetTrigger>
                <SheetContent>
                    <SheetHeader>
                        <SheetTitle>Filter Matches</SheetTitle>
                        <SheetDescription>Select countries and leagues to display.</SheetDescription>
                    </SheetHeader>
                    <div className="py-4">
                        <FilterContent {...props} />
                    </div>
                </SheetContent>
            </Sheet>
        )
    }

    return (
        <Card>
            <CardHeader><CardTitle>Filter by League</CardTitle></CardHeader>
            <CardContent>
                <FilterContent {...props} />
            </CardContent>
        </Card>
    );
}
