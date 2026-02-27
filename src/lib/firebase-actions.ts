'use client';
import {
  doc,
  setDoc,
  addDoc,
  collection,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/firebase';
import type { AppUser, Match } from '@/lib/types';

export const createUserProfileDocument = async (user: AppUser) => {
  if (!user) return;
  const userRef = doc(db, 'users', user.uid);
  const { email, displayName, photoURL } = user;
  try {
    await setDoc(
      userRef,
      {
        displayName,
        email,
        photoURL,
      },
      { merge: true }
    );
  } catch (error) {
    console.error('Error creating user profile:', error);
  }
};

export const submitPrediction = async (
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
