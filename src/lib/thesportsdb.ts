// src/lib/thesportsdb.ts
import { doc, getDoc, setDoc, type Firestore, serverTimestamp } from 'firebase/firestore';

async function fetchTeamFromAPI(teamName: string): Promise<any | null> {
    try {
        const response = await fetch(`/api/thesportsdb/searchteams.php?t=${encodeURIComponent(teamName)}`);
        if (!response.ok) {
            console.error(`TheSportsDB API error for ${teamName}: Status ${response.status}`);
            return null;
        }
        const data = await response.json();
        return data.teams?.[0] || null;
    } catch (error) {
        console.error(`Error fetching from TheSportsDB for ${teamName}:`, error);
        return null;
    }
}


export async function getTeamBadge(db: Firestore, teamName: string): Promise<string | null> {
    if (!teamName) return null;

    const teamNameKey = teamName.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const badgeRef = doc(db, 'team_badges', teamNameKey);

    // 1. Check cache
    try {
        const docSnap = await getDoc(badgeRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            // Cache is valid for 7 days
            const cacheAge = Date.now() - data.cachedAt.toDate().getTime();
            if (cacheAge < 7 * 24 * 60 * 60 * 1000) {
                 return data.badgeUrl;
            }
        }
    } catch (error) {
        console.error("Error reading badge from Firestore cache:", error);
    }

    // 2. Fetch from API if not in cache or cache is stale
    const teamData = await fetchTeamFromAPI(teamName);
    const badgeUrl: string | null = teamData?.strTeamBadge ? `${teamData.strTeamBadge}/preview` : null;


    // 3. Cache the result (even if it's null)
    try {
        await setDoc(badgeRef, { teamName, badgeUrl, cachedAt: serverTimestamp() });
    } catch (error) {
        console.error("Error writing badge to Firestore cache:", error);
    }
    
    return badgeUrl;
}
