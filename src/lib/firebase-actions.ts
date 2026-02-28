import {
  doc,
  setDoc,
  addDoc,
  collection,
  serverTimestamp,
  type Firestore,
  getDoc,
} from 'firebase/firestore';
import type { AppUser, Match } from '@/lib/types';
import type { GenerateMatchInsightsOutput } from '@/ai/insights-schema';

export const createUserProfileDocument = async (db: Firestore, user: AppUser) => {
  if (!user) return;
  const userRef = doc(db, 'users', user.uid);

  try {
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      // This is a new user. Create the document with initial stats.
      const { email, displayName, photoURL } = user;
      await setDoc(userRef, {
        displayName: displayName ?? email,
        email,
        photoURL: photoURL ?? null,
        createdAt: serverTimestamp(),
        totalPredictions: 0,
        correctPredictions: 0,
        accuracy: 0,
      });
    } else {
      // Existing user, just merge potential profile changes from the auth provider.
      // This won't overwrite their existing stats.
      await setDoc(
        userRef,
        {
          displayName: user.displayName ?? userSnap.data()?.displayName,
          email: user.email,
          photoURL: user.photoURL ?? userSnap.data()?.photoURL,
        },
        { merge: true }
      );
    }
  } catch (error) {
    console.error('Error creating or updating user profile document:', error);
    // We don't re-throw the error to avoid blocking the login/signup flow.
    // A user can still use the app; their profile data just might be incomplete.
  }
};

export const submitPrediction = async (
  db: Firestore,
  userId: string,
  match: Match,
  prediction: {
    outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';
    homeScore?: number;
    awayScore?: number;
  }
) => {
  const predictionRef = collection(db, 'predictions');
  try {
    await addDoc(predictionRef, {
      userId,
      matchId: match.id,
      predictedOutcome: prediction.outcome,
      predictedScore:
        prediction.homeScore !== undefined && prediction.awayScore !== undefined
          ? { home: prediction.homeScore, away: prediction.awayScore }
          : null,
      createdAt: serverTimestamp(),
      match: {
          homeTeamName: match.homeTeam.name,
          awayTeamName: match.awayTeam.name,
          date: match.date,
      }
    });
  } catch (error) {
    console.error('Error submitting prediction:', error);
    throw new Error('Failed to submit prediction.');
  }
};

export const getCachedInsight = async (db: Firestore, matchId: string): Promise<GenerateMatchInsightsOutput | null> => {
    const insightRef = doc(db, 'match_insights', matchId);
    const docSnap = await getDoc(insightRef);
    if (docSnap.exists()) {
        return docSnap.data() as GenerateMatchInsightsOutput;
    }
    return null;
};

export const cacheInsight = async (db: Firestore, matchId: string, insight: GenerateMatchInsightsOutput) => {
    const insightRef = doc(db, 'match_insights', matchId);
    try {
        await setDoc(insightRef, insight);
    } catch (error) {
        console.error("Error caching insight: ", error);
        // Don't throw, caching failure is not critical
    }
};

export const getNoteForMatch = async (db: Firestore, userId: string, matchId: string): Promise<string | null> => {
    const noteRef = doc(db, 'users', userId, 'notes', matchId);
    try {
        const docSnap = await getDoc(noteRef);
        if (docSnap.exists()) {
            return docSnap.data().content;
        }
        return null;
    } catch (error) {
        console.error("Error fetching note:", error);
        return null; // Don't block UI for note fetching errors
    }
};

export const saveNoteForMatch = async (db: Firestore, userId: string, matchId: string, content: string) => {
    const noteRef = doc(db, 'users', userId, 'notes', matchId);
    const docSnap = await getDoc(noteRef);

    try {
        if (docSnap.exists()) {
            // Update existing note
             await setDoc(noteRef, {
                content,
                updatedAt: serverTimestamp(),
            }, { merge: true });
        } else {
            // Create new note
            await setDoc(noteRef, {
                userId,
                matchId,
                content,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            });
        }
    } catch (error) {
        console.error("Error saving note:", error);
        throw new Error("Failed to save note.");
    }
};
