"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { languageLabels, t, type Language } from "@/lib/i18n";
import {
  formatPoints,
  getPlayerStats,
  getStandings,
  type Tournament,
} from "@/lib/tournament";

type LiveTournamentSnapshot = {
  tournament: Tournament;
  updatedAt: number;
};

export default function WatchTournamentPageClient({
  tournamentId,
}: {
  tournamentId: string;
}) {
  const [language, setLanguage] = useState<Language>("zh");
  const [snapshot, setSnapshot] = useState<LiveTournamentSnapshot | null>(null);
  const tournament = snapshot?.tournament;
  const standings = useMemo(
    () => (tournament ? getStandings(tournament) : []),
    [tournament]
  );
  const playerStats = useMemo(
    () => (tournament ? getPlayerStats(tournament) : []),
    [tournament]
  );

  useEffect(() => {
    const source = new EventSource(`/api/live/tournaments/${tournamentId}`);

    source.onmessage = (event) => {
      setSnapshot(JSON.parse(event.data) as LiveTournamentSnapshot);
    };

    return () => source.close();
  }, [tournamentId]);

  return (
    <main className="min-h-screen bg-[#f5f1e8] text-slate-950">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-6 lg:px-8">
        <header className="flex flex-col justify-between gap-4 border-b border-stone-300 pb-5 lg:flex-row lg:items-end">
          <div>
            <p className="text-sm font-semibold text-emerald-800">
              {t("spectatorView", language)}
            </p>
            <h1 className="mt-2 text-4xl font-bold tracking-normal">
              {tournament?.name ?? "Riichi Log"}
            </h1>
            {tournament ? (
              <p className="mt-2 text-sm text-slate-600">
                {t("umaPoints", language)} {tournament.uma.first}/
                {tournament.uma.second}/{tournament.uma.third}/
                {tournament.uma.fourth}
              </p>
            ) : null}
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

        {tournament ? (
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <section className="rounded border border-stone-300 bg-white p-4 shadow-sm">
              <h2 className="text-xl font-semibold">
                {t("activeGames", language)}
              </h2>
              <div className="mt-4 grid gap-3">
                {tournament.games.length ? (
                  tournament.games.map((game) => (
                    <div
                      className="grid gap-2 rounded border border-stone-300 px-4 py-3 sm:grid-cols-[1fr_auto]"
                      key={game.id}
                    >
                      <div className="min-w-0">
                        <span className="block truncate font-semibold">
                          {game.name}
                        </span>
                        <span className="text-sm text-slate-500">
                          {game.status === "finished"
                            ? t("finished", language)
                            : t("active", language)}
                        </span>
                      </div>
                      <Link
                        className="font-semibold text-emerald-800"
                        href={`/watch/${game.id}`}
                      >
                        {t("watch", language)}
                      </Link>
                    </div>
                  ))
                ) : (
                  <p className="rounded border border-dashed border-stone-300 p-8 text-center text-slate-500">
                    {t("waitingForScores", language)}
                  </p>
                )}
              </div>
            </section>

            <aside className="grid gap-6">
              <section className="rounded border border-stone-300 bg-white p-4 shadow-sm">
                <h2 className="text-xl font-semibold">
                  {t("standings", language)}
                </h2>
                <div className="mt-3 grid gap-2">
                  {standings.map((player, index) => (
                    <div
                      className="flex items-center justify-between rounded border border-stone-200 px-3 py-2"
                      key={player.id}
                    >
                      <div>
                        <p className="font-semibold">
                          {index + 1}. {player.name}
                        </p>
                        <p className="text-sm text-slate-500">
                          {player.games} {t("finishedGames", language)}
                        </p>
                      </div>
                      <p className="text-lg font-bold">
                        {formatPoints(player.points)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </aside>
          </div>
        ) : (
          <p className="rounded border border-stone-300 bg-white p-8 text-center text-slate-500 shadow-sm">
            {t("waitingForScores", language)}
          </p>
        )}

        {tournament ? (
          <section className="rounded border border-stone-300 bg-white p-4 shadow-sm">
            <h2 className="text-xl font-semibold">
              {t("playerStats", language)}
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-left text-slate-500">
                    <th className="py-2 pr-3 font-semibold">
                      {t("player", language)}
                    </th>
                    <th className="py-2 pr-3 font-semibold">
                      {t("hanchanCount", language)}
                    </th>
                    <th className="py-2 pr-3 font-semibold">
                      {t("wins", language)}
                    </th>
                    <th className="py-2 pr-3 font-semibold">
                      {t("tsumoWins", language)}
                    </th>
                    <th className="py-2 pr-3 font-semibold">
                      {t("ronDealIns", language)}
                    </th>
                    <th className="py-2 pr-3 font-semibold">
                      {t("dealInRate", language)}
                    </th>
                    <th className="py-2 pr-3 font-semibold">
                      {t("tsumoRate", language)}
                    </th>
                    <th className="py-2 font-semibold">
                      {t("averageWinPoint", language)}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {playerStats.map((player) => (
                    <tr className="border-b border-stone-100" key={player.id}>
                      <td className="py-2 pr-3 font-semibold">{player.name}</td>
                      <td className="py-2 pr-3">{player.hanchans}</td>
                      <td className="py-2 pr-3">{player.wins}</td>
                      <td className="py-2 pr-3">{player.tsumoWins}</td>
                      <td className="py-2 pr-3">{player.dealIns}</td>
                      <td className="py-2 pr-3">
                        {formatPercent(player.dealInRate)}
                      </td>
                      <td className="py-2 pr-3">
                        {formatPercent(player.tsumoRate)}
                      </td>
                      <td className="py-2">
                        {Math.round(player.averageWinPoint)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </section>
    </main>
  );
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}
