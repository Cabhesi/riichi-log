"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { seatWinds, type SeatWind } from "@/lib/scoring";
import { languageLabels, t, type Language } from "@/lib/i18n";
import {
  seatLabels,
  startingScores,
  type Game,
  type Player,
} from "@/lib/tournament";
import { useTournamentStore } from "@/lib/useTournamentStore";
import { nanoid } from "nanoid";

export default function NewGamePageClient({
  tournamentId,
}: {
  tournamentId: string;
}) {
  const router = useRouter();
  const { hasLoaded, tournaments, upsertTournament } = useTournamentStore();
  const [language, setLanguage] = useState<Language>("zh");
  const [message, setMessage] = useState("");
  const [seatPlayerIds, setSeatPlayerIds] = useState<Record<SeatWind, string>>({
    east: "",
    south: "",
    west: "",
    north: "",
  });
  const tournament = tournaments.find((item) => item.id === tournamentId);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!tournament) {
        return;
      }

      setSeatPlayerIds({
        east: tournament.players[0]?.id ?? "",
        south: tournament.players[1]?.id ?? "",
        west: tournament.players[2]?.id ?? "",
        north: tournament.players[3]?.id ?? "",
      });
    }, 0);

    return () => window.clearTimeout(timer);
  }, [tournament]);

  function startGame() {
    if (!tournament) {
      return;
    }

    const selectedIds = seatWinds.map((seat) => seatPlayerIds[seat]);
    const uniqueSelectedIds = new Set(selectedIds);

    if (
      selectedIds.some((id) => !id) ||
      uniqueSelectedIds.size !== seatWinds.length
    ) {
      setMessage(t("duplicatePlayers", language));
      return;
    }

    const playerById = new Map(
      tournament.players.map((player) => [player.id, player])
    );
    const seats = seatWinds.reduce(
      (assignedSeats, seat) => ({
        ...assignedSeats,
        [seat]: playerById.get(seatPlayerIds[seat]) as Player,
      }),
      {} as Record<(typeof seatWinds)[number], Player>
    );
    const game: Game = {
      id: nanoid(),
      name: `${t("games", language)} ${tournament.games.length + 1}`,
      status: "active",
      seats,
      scores: { ...startingScores },
      dealer: "east",
      roundWind: "east",
      roundNumber: 1,
      honba: 0,
      riichiSticks: 0,
      hands: [],
    };

    upsertTournament({
      ...tournament,
      games: [game, ...tournament.games],
    });
    setMessage(t("gameStarted", language));
    router.push(`/tournaments/${tournament.id}/games/${game.id}`);
  }

  if (!hasLoaded) {
    return <main className="min-h-screen bg-[#f5f1e8]" />;
  }

  if (!tournament) {
    return (
      <main className="min-h-screen bg-[#f5f1e8] px-5 py-8 text-slate-950">
        <div className="mx-auto max-w-3xl rounded border border-stone-300 bg-white p-8 text-center">
          <p>{t("noTournament", language)}</p>
          <Link className="mt-4 inline-block font-semibold text-emerald-800" href="/">
            {t("backHome", language)}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f1e8] text-slate-950">
      <section className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-5 py-6 lg:px-8">
        <header className="flex flex-col justify-between gap-4 border-b border-stone-300 pb-5 sm:flex-row sm:items-end">
          <div>
            <Link
              className="text-sm font-semibold text-emerald-800"
              href={`/tournaments/${tournament.id}`}
            >
              {t("backTournament", language)}
            </Link>
            <h1 className="mt-2 text-4xl font-bold tracking-normal">
              {t("startGame", language)}
            </h1>
            <p className="mt-2 text-sm text-slate-600">{tournament.name}</p>
          </div>
          <select
            className="rounded border border-stone-300 bg-white px-3 py-2"
            value={language}
            onChange={(event) => setLanguage(event.target.value as Language)}
          >
            {(Object.keys(languageLabels) as Language[]).map((key) => (
              <option key={key} value={key}>
                {languageLabels[key]}
              </option>
            ))}
          </select>
        </header>

        {message ? (
          <p className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            {message}
          </p>
        ) : null}

        <section className="rounded border border-stone-300 bg-white p-4 shadow-sm">
          <h2 className="text-xl font-semibold">
            {t("hanchanPlayers", language)}
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {seatWinds.map((seat) => (
              <label className="text-sm font-medium" key={seat}>
                {seatLabels[seat][language]}
                <select
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-2"
                  value={seatPlayerIds[seat]}
                  onChange={(event) =>
                    setSeatPlayerIds((current) => ({
                      ...current,
                      [seat]: event.target.value,
                    }))
                  }
                >
                  {tournament.players.map((player) => (
                    <option key={player.id} value={player.id}>
                      {player.name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              className="rounded bg-slate-950 px-4 py-2 font-semibold text-white transition hover:bg-slate-800"
              onClick={startGame}
            >
              {t("startGame", language)}
            </button>
            <Link
              className="rounded border border-stone-300 bg-white px-4 py-2 font-semibold text-slate-950 transition hover:border-slate-950"
              href={`/tournaments/${tournament.id}/edit`}
            >
              {t("roster", language)}
            </Link>
          </div>
        </section>
      </section>
    </main>
  );
}
