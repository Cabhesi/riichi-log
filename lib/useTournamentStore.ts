"use client";

import { useEffect, useState } from "react";
import type { Tournament } from "./tournament";

const STORAGE_KEY = "riichi-log:tournaments";

export function useTournamentStore() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = window.localStorage.getItem(STORAGE_KEY);

      if (saved) {
        try {
          setTournaments(JSON.parse(saved) as Tournament[]);
        } catch {
          window.localStorage.removeItem(STORAGE_KEY);
        }
      }

      setHasLoaded(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hasLoaded) {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tournaments));
  }, [hasLoaded, tournaments]);

  function upsertTournament(nextTournament: Tournament) {
    setTournaments((current) => {
      const exists = current.some(
        (tournament) => tournament.id === nextTournament.id
      );

      if (!exists) {
        return [nextTournament, ...current];
      }

      return current.map((tournament) =>
        tournament.id === nextTournament.id ? nextTournament : tournament
      );
    });
  }

  return {
    hasLoaded,
    tournaments,
    setTournaments,
    upsertTournament,
  };
}
