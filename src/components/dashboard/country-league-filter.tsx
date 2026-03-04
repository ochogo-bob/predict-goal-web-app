'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useIsMobile } from '@/hooks/use-mobile';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Filter, X } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '../ui/badge';

export type LeagueInfo = {
    id: string;
    name: string;
    logo: string;
    type: string;
};

export type CountryLeagueData = {
    name: string;
    flag: string | null;
    leagues: LeagueInfo[];
};

type FilterProps = {
    data: CountryLeagueData[];
    selectedLeagues: string[];
    onSelectedLeaguesChange: (leagues: string[]) => void;
};

function FilterContent({ data, selectedLeagues, onSelectedLeaguesChange }: FilterProps) {

    const handleLeagueChange = (leagueId: string, checked: boolean) => {
        if (checked) {
            onSelectedLeaguesChange([...selectedLeagues, leagueId]);
        } else {
            onSelectedLeaguesChange(selectedLeagues.filter(l => l !== leagueId));
        }
    };

    const isCountrySelected = (country: CountryLeagueData) => {
        return country.leagues.every(l => selectedLeagues.includes(l.id));
    }

    const handleCountryChange = (country: CountryLeagueData, checked: boolean) => {
        const countryLeagueIds = country.leagues.map(l => l.id);
        if(checked) {
            const newSelection = [...new Set([...selectedLeagues, ...countryLeagueIds])];
            onSelectedLeaguesChange(newSelection);
        } else {
            onSelectedLeaguesChange(selectedLeagues.filter(l => !countryLeagueIds.includes(l)));
        }
    }
    
    // Sort data alphabetically by country name
    const sortedData = [...data].sort((a, b) => a.name.localeCompare(b.name));

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h4 className="font-semibold">Leagues by Country</h4>
                {selectedLeagues.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={() => onSelectedLeaguesChange([])}>
                        <X className="mr-2 h-4 w-4" /> Clear All
                    </Button>
                )}
            </div>
            <ScrollArea className="h-[calc(100vh-22rem)] pr-4">
                <Accordion type="multiple" className="w-full" defaultValue={['England', 'Spain', 'Italy', 'Germany', 'France']}>
                    {sortedData.map((country) => (
                        <AccordionItem value={country.name} key={country.name}>
                            <AccordionTrigger className="text-base hover:no-underline">
                                <div className="flex items-center justify-between w-full">
                                    <div className="flex items-center gap-2">
                                        {country.flag && <Image src={country.flag} alt={country.name} width={20} height={15} />}
                                        <span className="truncate max-w-[150px]">{country.name}</span>
                                    </div>
                                    <Badge variant="secondary" className="mr-2">{country.leagues.length}</Badge>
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
                                        <div key={league.id} className="flex items-center space-x-2 pl-4 p-1 rounded-md hover:bg-secondary/50">
                                            <Checkbox
                                                id={league.id}
                                                checked={selectedLeagues.includes(league.id)}
                                                onCheckedChange={(checked) => handleLeagueChange(league.id, !!checked)}
                                            />
                                            <label htmlFor={league.id} className="flex-1 text-sm text-muted-foreground cursor-pointer flex items-center gap-2">
                                                 {league.logo && <Image src={league.logo} alt={league.name} width={16} height={16} className="bg-white rounded-full object-contain p-0.5"/>}
                                                <span className="truncate">{league.name}</span>
                                            </label>
                                            <Badge variant="outline" className="text-xs">{league.type}</Badge>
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
