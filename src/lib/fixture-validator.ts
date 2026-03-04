// src/lib/fixture-validator.ts

// Known incorrect fixtures from API providers
// Format: [homeTeam, awayTeam, dateString]
export const KNOWN_INCORRECT_FIXTURES: Array<[string, string, string]> = [
  // Manchester Derby - doesn't exist in March 2026 (actual derby was Jan 17)
  ['Manchester United', 'Manchester City', '2026-03-06'],
  ['Manchester Utd', 'Manchester City', '2026-03-06'],
  ['Man United', 'Man City', '2026-03-06'],
  ['Man Utd', 'Man City', '2026-03-06'],
  ['Manchester United', 'Manchester City', 'Fri, Mar 6'],
  // Add more known incorrect fixtures here as discovered
];

/**
 * Validates if a fixture is real based on known data sources
 * @param homeTeam - Home team name
 * @param awayTeam - Away team name  
 * @param dateStr - Date string (can be in various formats)
 * @returns boolean - true if fixture appears to be real, false if known incorrect
 */
export function validateFixture(homeTeam: string, awayTeam: string, dateStr: string): boolean {
  // Normalize team names for comparison
  const normalizeTeam = (name: string): string => {
    return name
      .toLowerCase()
      .replace('manchester united', 'man utd')
      .replace('manchester city', 'man city')
      .replace('man united', 'man utd')
      .replace('manchester', 'man')
      .replace('utd', 'united')
      .trim();
  };
  
  const normalizedHome = normalizeTeam(homeTeam);
  const normalizedAway = normalizeTeam(awayTeam);
  
  // Extract date in YYYY-MM-DD format if possible
  let normalizedDate = dateStr;
  if (dateStr.includes('Mar')) {
    // Handle "Fri, Mar 6" format
    const match = dateStr.match(/Mar (\d+)/);
    if (match) {
      const day = match[1].padStart(2, '0');
      normalizedDate = `2026-03-${day}`;
    }
  }
  
  // Check against known incorrect fixtures
  for (const [badHome, badAway, badDate] of KNOWN_INCORRECT_FIXTURES) {
    const normalizedBadHome = normalizeTeam(badHome);
    const normalizedBadAway = normalizeTeam(badAway);
    
    // Check if this match is on our blocklist
    const homeMatches = normalizedHome.includes(normalizedBadHome) || normalizedBadHome.includes(normalizedHome);
    const awayMatches = normalizedAway.includes(normalizedBadAway) || normalizedBadAway.includes(normalizedAway);
    const dateMatches = normalizedDate.includes(badDate) || badDate.includes(normalizedDate);
    
    if (homeMatches && awayMatches && dateMatches) {
      console.warn(`⚠️ Filtered out known incorrect fixture: ${homeTeam} vs ${awayTeam} on ${dateStr}`);
      return false; // This is a known incorrect fixture
    }
  }
  
  return true; // Fixture passed validation
}