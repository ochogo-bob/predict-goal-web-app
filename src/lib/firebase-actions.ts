import {
  doc,
  setDoc,
  addDoc,
  collection,
  serverTimestamp,
  type Firestore,
} from 'firebase/firestore';
import type { AppUser, Match } from '@/lib/types';

export const createUserProfileDocument = async (db: Firestore, user: AppUser) => {
  if (!user) return;
  const userRef = doc(db, 'users', user.uid);
  const { email, displayName, photoURL } = user;
  try {
    await setDoc(
      userRef,
      {
        displayName: displayName ?? email,
        email,
        photoURL: photoURL ?? null,
      },
      { merge: true }
    );
  } catch (error) {
    console.error('Error creating user profile:', error);
    // Do not re-throw, we don't want to block user creation if this fails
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
