"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { languageLabels, t, type Language } from "@/lib/i18n";
import {
  formatPoints,
  getPlayerStats,
  getStandings,
} from "@/lib/tournament";
import { useTournamentStore } from "@/lib/useTournamentStore";

export default function TournamentPageClient({
  tournamentId,
}: {
  tournamentId: string;
}) {
  const { hasLoaded, tournaments, upsertTournament } = useTournamentStore();
  const [language, setLanguage] = useState<Language>("zh");
  const [message, setMessage] = useState("");
  const [copyNotice, setCopyNotice] = useState("");
  const tournament = tournaments.find((item) => item.id === tournamentId);
  const standings = useMemo(
    () => (tournament ? getStandings(tournament) : []),
    [tournament]
  );
  const playerStats = useMemo(
    () => (tournament ? getPlayerStats(tournament) : []),
    [tournament]
  );

  useEffect(() => {
    if (!tournament) {
      return;
    }

    void fetch(`/api/live/tournaments/${tournament.id}`, {
      body: JSON.stringify({ tournament }),
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      method: "POST",
    }).catch(() => {
      // The editable dashboard should stay usable if live viewing is closed.
    });
  }, [tournament]);

  function deleteGame(gameId: string) {
    if (!tournament || !window.confirm(t("confirmDeleteHanchan", language))) {
      return;
    }

    upsertTournament({
      ...tournament,
      games: tournament.games.filter((game) => game.id !== gameId),
    });
    setMessage(t("deleted", language));
  }

  async function copySpectatorLink() {
    if (!tournament) {
      return;
    }

    await copyToClipboard(getAbsoluteUrl(`/watch/tournaments/${tournament.id}`));
    setCopyNotice(t("copied", language));
    window.setTimeout(() => setCopyNotice(""), 1800);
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
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-6 lg:px-8">
        <header className="flex flex-col justify-between gap-4 border-b border-stone-300 pb-5 lg:flex-row lg:items-end">
          <div>
            <Link className="text-sm font-semibold text-emerald-800" href="/">
              {t("backHome", language)}
            </Link>
            <h1 className="mt-2 text-4xl font-bold tracking-normal">
              {tournament.name}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {t("umaPoints", language)} {tournament.uma.first}/
              {tournament.uma.second}/{tournament.uma.third}/
              {tournament.uma.fourth}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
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
            <div className="group relative w-32">
              <Link
                className="block w-full rounded border border-slate-300 bg-white px-4 py-2 text-center font-semibold text-slate-950 transition hover:border-slate-950"
                href={`/watch/tournaments/${tournament.id}`}
                target="_blank"
              >
                {t("spectatorLink", language)}
              </Link>
              <div
                className="pointer-events-none absolute right-0 top-full z-20 max-h-0 w-full overflow-hidden rounded-b border border-t-0 border-stone-300 bg-white opacity-0 shadow-lg transition-[max-height,opacity] duration-150 group-hover:pointer-events-auto group-hover:max-h-12 group-hover:opacity-100"
              >
                <button
                  className="block w-full truncate px-4 py-2 text-center text-sm font-semibold text-slate-800 transition hover:bg-stone-50"
                  onClick={copySpectatorLink}
                  type="button"
                >
                  {t("copySpectatorLink", language)}
                </button>
              </div>
            </div>
            <Link
              className="rounded border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-950 transition hover:border-slate-950"
              href={`/tournaments/${tournament.id}/edit`}
            >
              {t("tournamentSettings", language)}
            </Link>
            <Link
              className="rounded bg-slate-950 px-4 py-2 font-semibold text-white transition hover:bg-slate-800"
              href={`/tournaments/${tournament.id}/new-game`}
            >
              {t("startGame", language)}
            </Link>
          </div>
        </header>

        {copyNotice ? (
          <p className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900">
            {copyNotice}
          </p>
        ) : null}

        {message ? (
          <p className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            {message}
          </p>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <section className="rounded border border-stone-300 bg-white p-4 shadow-sm">
            <h2 className="text-xl font-semibold">
              {t("activeGames", language)}
            </h2>
            <div className="mt-4 grid gap-3">
              {tournament.games.length ? (
                tournament.games.map((game) => (
                  <div
                    className="grid gap-2 rounded border border-stone-300 px-4 py-3 transition hover:border-emerald-800 hover:bg-emerald-50 sm:grid-cols-[1fr_auto]"
                    key={game.id}
                  >
                    <Link
                      className="min-w-0"
                      href={`/tournaments/${tournament.id}/games/${game.id}`}
                    >
                      <span className="block truncate font-semibold">
                        {game.name}
                      </span>
                      <span className="text-sm text-slate-500">
                        {game.status === "finished"
                          ? t("finished", language)
                          : t("active", language)}
                      </span>
                    </Link>
                    <div className="flex items-center gap-3">
                      <Link
                        className="font-semibold text-emerald-800"
                        href={`/tournaments/${tournament.id}/games/${game.id}`}
                      >
                        {t("open", language)}
                      </Link>
                      <Link
                        className="font-semibold text-slate-700"
                        href={`/watch/${game.id}`}
                        target="_blank"
                      >
                        {t("watch", language)}
                      </Link>
                      <button
                        className="rounded border border-rose-300 px-2 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                        onClick={() => deleteGame(game.id)}
                        type="button"
                      >
                        {t("deleteHanchan", language)}
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded border border-dashed border-stone-300 p-8 text-center text-slate-500">
                  <p>{t("startGame", language)}</p>
                  <Link
                    className="mt-3 inline-block rounded bg-slate-950 px-4 py-2 font-semibold text-white"
                    href={`/tournaments/${tournament.id}/new-game`}
                  >
                    {t("startGame", language)}
                  </Link>
                </div>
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
      </section>
    </main>
  );
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function getAbsoluteUrl(path: string): string {
  if (typeof window === "undefined") {
    return path;
  }

  return `${window.location.origin}${path}`;
}

async function copyToClipboard(text: string) {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
}
