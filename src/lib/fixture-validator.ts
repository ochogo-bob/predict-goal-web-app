// src/lib/fixture-validator.ts

// Simplified Match type for validation purposes
interface ValidatableFixture {
    homeTeam: { name: string };
    awayTeam: { name: string };
    date: string; // ISO String
}

// Known incorrect fixtures reported by the API.
// This list can be updated as more data quality issues are found.
const KNOWN_INCORRECT_FIXTURES = [
  { 
    homeTeamName: 'Manchester United', 
    awayTeamName: 'Manchester City',
    // The API sometimes incorrectly reports a derby on March 6th, 2026.
    // This is a known data quality issue from the source.
    dateSubstring: '2026-03-06',
    reason: 'Incorrect date for Manchester Derby. The official fixture was on a different date.'
  }
];

/**
 * Validates a fixture against a list of known incorrect data from the API.
 * This acts as a manual override layer to ensure data quality.
 * @param fixture The fixture object from the API.
 * @returns `false` if the fixture is a known incorrect one, `true` otherwise.
 */
export function validateFixture(fixture: ValidatableFixture): boolean {
  for (const incorrect of KNOWN_INCORRECT_FIXTURES) {
    const isIncorrect = 
      fixture.homeTeam.name === incorrect.homeTeamName &&
      fixture.awayTeam.name === incorrect.awayTeamName &&
      fixture.date.startsWith(incorrect.dateSubstring);

    if (isIncorrect) {
      console.warn(`[Fixture Validator] Filtering out known incorrect fixture: ${fixture.homeTeam.name} vs ${fixture.awayTeam.name} on ${fixture.date}. Reason: ${incorrect.reason}`);
      return false; // This is a known incorrect fixture, filter it out.
    }
  }
  
  return true; // The fixture is not in the known incorrect list.
}
