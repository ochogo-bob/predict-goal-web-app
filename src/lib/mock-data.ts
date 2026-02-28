import { CountryLeagueData } from "@/components/dashboard/country-league-filter";
import { Match } from "./types";
import { addDays, subDays } from "date-fns";

const now = new Date();

export const mockLeaguesGroupedByCountry: CountryLeagueData[] = [
  {
    name: "England",
    flag: "https://media.api-sports.io/flags/gb.svg",
    leagues: [
      { id: "39", name: "Premier League", logo: "https://media.api-sports.io/leagues/39.png", type: "League" },
      { id: "45", name: "FA Cup", logo: "https://media.api-sports.io/leagues/45.png", type: "Cup" },
      { id: "40", name: "Championship", logo: "https://media.api-sports.io/leagues/40.png", type: "League" },
      { id: "48", name: "League Cup", logo: "https://media.api-sports.io/leagues/48.png", type: "Cup" },
    ],
    matchCount: 0,
  },
  {
    name: "Spain",
    flag: "https://media.api-sports.io/flags/es.svg",
    leagues: [
      { id: "140", name: "La Liga", logo: "https://media.api-sports.io/leagues/140.png", type: "League" },
      { id: "141", name: "Segunda División", logo: "https://media.api-sports.io/leagues/141.png", type: "League" },
      { id: "143", name: "Copa del Rey", logo: "https://media.api-sports.io/leagues/143.png", type: "Cup" },
    ],
    matchCount: 0,
  },
  {
    name: "Italy",
    flag: "https://media.api-sports.io/flags/it.svg",
    leagues: [
      { id: "135", name: "Serie A", logo: "https://media.api-sports.io/leagues/135.png", type: "League" },
      { id: "136", name: "Serie B", logo: "https://media.api-sports.io/leagues/136.png", type: "League" },
      { id: "137", name: "Coppa Italia", logo: "https://media.api-sports.io/leagues/137.png", type: "Cup" },
    ],
    matchCount: 0,
  },
  {
    name: "Germany",
    flag: "https://media.api-sports.io/flags/de.svg",
    leagues: [
      { id: "78", name: "Bundesliga", logo: "https://media.api-sports.io/leagues/78.png", type: "League" },
      { id: "79", name: "2. Bundesliga", logo: "https://media.api-sports.io/leagues/79.png", type: "League" },
      { id: "81", name: "DFB Pokal", logo: "https://media.api-sports.io/leagues/81.png", type: "Cup" },
    ],
    matchCount: 0,
  },
  {
    name: "France",
    flag: "https://media.api-sports.io/flags/fr.svg",
    leagues: [
      { id: "61", name: "Ligue 1", logo: "https://media.api-sports.io/leagues/61.png", type: "League" },
      { id: "62", name: "Ligue 2", logo: "https://media.api-sports.io/leagues/62.png", type: "League" },
      { id: "65", name: "Coupe de France", logo: "https://media.api-sports.io/leagues/65.png", type: "Cup" },
    ],
    matchCount: 0,
  },
  {
      name: "Brazil",
      flag: "https://media.api-sports.io/flags/br.svg",
      leagues: [
          { id: "71", name: "Serie A", logo: "https://media.api-sports.io/leagues/71.png", type: "League" },
          { id: "73", name: "Copa do Brasil", logo: "https://media.api-sports.io/leagues/73.png", type: "Cup" }
      ],
      matchCount: 0
  },
  {
      name: "Argentina",
      flag: "https://media.api-sports.io/flags/ar.svg",
      leagues: [
          { id: "128", name: "Liga Profesional Argentina", logo: "https://media.api-sports.io/leagues/128.png", type: "League" }
      ],
      matchCount: 0
  },
  {
      name: "Netherlands",
      flag: "https://media.api-sports.io/flags/nl.svg",
      leagues: [
          { id: "88", name: "Eredivisie", logo: "https://media.api-sports.io/leagues/88.png", type: "League" }
      ],
      matchCount: 0
  },
  {
      name: "Portugal",
      flag: "https://media.api-sports.io/flags/pt.svg",
      leagues: [
          { id: "94", name: "Primeira Liga", logo: "https://media.api-sports.io/leagues/94.png", type: "League" }
      ],
      matchCount: 0
  },
  {
      name: "USA",
      flag: "https://media.api-sports.io/flags/us.svg",
      leagues: [
          { id: "253", name: "Major League Soccer", logo: "https://media.api-sports.io/leagues/253.png", type: "League" }
      ],
      matchCount: 0
  },
  {
      name: "Mexico",
      flag: "https://media.api-sports.io/flags/mx.svg",
      leagues: [
          { id: "262", name: "Liga MX", logo: "https://media.api-sports.io/leagues/262.png", type: "League" }
      ],
      matchCount: 0
  },
   {
      name: "International",
      flag: "https://media.api-sports.io/flags/un.svg",
      leagues: [
          { id: "2", name: "UEFA Champions League", logo: "https://media.api-sports.io/leagues/2.png", type: "Cup" },
          { id: "3", name: "UEFA Europa League", logo: "https://media.api-sports.io/leagues/3.png", type: "Cup" }
      ],
      matchCount: 0
  },
];


const getTeamLogo = (teamName: string) => {
    // A simple function to generate a consistent placeholder logo URL
    const seed = teamName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    return {
        id: seed,
        url: `https://picsum.photos/seed/${seed}/100`,
        hint: 'football club logo'
    };
};

export const mockMatches: Match[] = [
  // Premier League (39)
  {
    id: 'mock-1',
    homeTeam: { name: 'Manchester United', logo: getTeamLogo('Manchester United') },
    awayTeam: { name: 'Manchester City', logo: getTeamLogo('Manchester City') },
    date: addDays(now, 2).toISOString(),
    status: 'upcoming',
    homeTeamForm: 'W-D-W-L-W',
    awayTeamForm: 'W-W-W-D-W',
    headToHead: 'In the last 10 meetings, Man Utd won 4, Man City won 5, and 1 was a draw.',
    historicalData: 'Man City are the reigning champions. Man Utd finished 3rd last season.',
    league: 'Premier League',
    leagueId: '39',
    country: 'England',
    keyInjuriesAndSuspensions: ['Marcus Rashford (Out)', 'Kevin De Bruyne (Questionable)'],
  },
  {
    id: 'mock-2',
    homeTeam: { name: 'Liverpool', logo: getTeamLogo('Liverpool') },
    awayTeam: { name: 'Arsenal', logo: getTeamLogo('Arsenal') },
    date: addDays(now, 4).toISOString(),
    status: 'upcoming',
    homeTeamForm: 'D-W-W-L-D',
    awayTeamForm: 'W-W-L-W-W',
    headToHead: 'Liverpool has a strong home record against Arsenal, winning 6 of the last 8 at Anfield.',
    historicalData: 'Arsenal has the best defense in the league this season, while Liverpool has the best attack.',
    league: 'Premier League',
    leagueId: '39',
    country: 'England',
    keyInjuriesAndSuspensions: ['Bukayo Saka (Fit)', 'Mohamed Salah (Fit)'],
  },
  // La Liga (140)
  {
    id: 'mock-3',
    homeTeam: { name: 'Real Madrid', logo: getTeamLogo('Real Madrid') },
    awayTeam: { name: 'Barcelona', logo: getTeamLogo('Barcelona') },
    date: addDays(now, 3).toISOString(),
    status: 'upcoming',
    homeTeamForm: 'W-W-W-W-D',
    awayTeamForm: 'W-D-W-W-L',
    headToHead: 'The classic "El Clásico". Real Madrid has won 3 of the last 5 encounters.',
    historicalData: 'Two of the most successful clubs in football history.',
    league: 'La Liga',
    leagueId: '140',
    country: 'Spain',
    keyInjuriesAndSuspensions: ['Jude Bellingham (Suspended)', 'Frenkie de Jong (Out)'],
  },
  // Serie A (135)
  {
    id: 'mock-5',
    homeTeam: { name: 'Juventus', logo: getTeamLogo('Juventus') },
    awayTeam: { name: 'Inter Milan', logo: getTeamLogo('Inter Milan') },
    date: addDays(now, 5).toISOString(),
    status: 'upcoming',
    homeTeamForm: 'D-L-W-D-W',
    awayTeamForm: 'W-W-W-W-W',
    headToHead: 'The "Derby d\'Italia". Inter has been dominant in recent seasons.',
    historicalData: 'Inter are the current Serie A champions.',
    league: 'Serie A',
    leagueId: '135',
    country: 'Italy',
    keyInjuriesAndSuspensions: [],
  },
  // Finished Match
  {
    id: 'mock-4',
    homeTeam: { name: 'Arsenal', logo: getTeamLogo('Arsenal') },
    awayTeam: { name: 'Manchester United', logo: getTeamLogo('Manchester United') },
    date: subDays(now, 3).toISOString(),
    status: 'finished',
    result: { homeScore: 3, awayScore: 1 },
    homeTeamForm: 'W-W-W-D-W',
    awayTeamForm: 'L-W-D-W-L',
    headToHead: 'Matches between these two are often high-scoring.',
    historicalData: 'A classic Premier League rivalry.',
    league: 'Premier League',
    leagueId: '39',
    country: 'England',
    keyInjuriesAndSuspensions: [],
  },
];
