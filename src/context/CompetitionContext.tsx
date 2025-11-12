import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { LeaderboardEntry } from '../types';
import { db } from '../firebase';
import { doc, onSnapshot, updateDoc, setDoc, collection } from 'firebase/firestore';

interface CompetitionContextType {
  spotsFilled: number;
  totalSpots: number;
  leaderboard: LeaderboardEntry[];
  updateSpotsFilled: (spots: number) => Promise<void>;
}

const CompetitionContext = createContext<CompetitionContextType | undefined>(undefined);

const COMPETITION_DOC_ID = 'main';

export const CompetitionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [spotsFilled, setSpotsFilled] = useState(0);
  const totalSpots = 20;
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  
  useEffect(() => {
    const competitionDocRef = doc(db, "competition", COMPETITION_DOC_ID);
    
    const competitionUnsub = onSnapshot(competitionDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setSpotsFilled(data.spotsFilled || 0);
      } else {
        console.log("No competition document found. Creating one.");
        setDoc(competitionDocRef, { spotsFilled: 0 });
      }
    });

    const leaderboardColRef = collection(db, "leaderboard");
    const leaderboardUnsub = onSnapshot(leaderboardColRef, (querySnapshot) => {
        const entries: Omit<LeaderboardEntry, 'rank'>[] = [];
        querySnapshot.forEach((doc) => {
            entries.push({ id: doc.id, ...doc.data() } as Omit<LeaderboardEntry, 'rank'>);
        });
        
        const sortedData = entries
            .sort((a, b) => b.gain - a.gain)
            .map((entry, index) => ({ ...entry, rank: index + 1 }));

        setLeaderboard(sortedData);
    });

    return () => {
      competitionUnsub();
      leaderboardUnsub();
    };
  }, []);


  const updateSpotsFilled = async (spots: number) => {
    if (spots >= 0 && spots <= totalSpots) {
      const competitionDocRef = doc(db, "competition", COMPETITION_DOC_ID);
      await updateDoc(competitionDocRef, { spotsFilled: spots });
    }
  };

  const value = { spotsFilled, totalSpots, leaderboard, updateSpotsFilled };

  return <CompetitionContext.Provider value={value}>{children}</CompetitionContext.Provider>;
};

export const useCompetition = () => {
  const context = useContext(CompetitionContext);
  if (context === undefined) {
    throw new Error('useCompetition must be used within a CompetitionProvider');
  }
  return context;
};