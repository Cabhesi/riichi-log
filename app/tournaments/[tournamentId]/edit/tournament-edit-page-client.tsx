"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { seatWinds } from "@/lib/scoring";
import { languageLabels, t, type Language } from "@/lib/i18n";
import {
  defaultTournamentRules,
  getTournamentRules,
  normalizeTournamentRules,
  type Game,
  type TournamentRules,
} from "@/lib/tournament";
import { useTournamentStore } from "@/lib/useTournamentStore";
import { nanoid } from "nanoid";

export default function TournamentEditPageClient({
  tournamentId,
}: {
  tournamentId: string;
}) {
  const { hasLoaded, tournaments, upsertTournament } = useTournamentStore();
  const [language, setLanguage] = useState<Language>("zh");
  const [message, setMessage] = useState("");
  const [editableName, setEditableName] = useState("");
  const [editableUma, setEditableUma] = useState({
    first: 15,
    second: 5,
    third: -5,
    fourth: -15,
  });
  const [editableRules, setEditableRules] =
    useState<TournamentRules>(defaultTournamentRules);
  const [newPlayerName, setNewPlayerName] = useState("");
  const tournament = tournaments.find((item) => item.id === tournamentId);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!tournament) {
        return;
      }

      setEditableName(tournament.name);
      setEditableUma(tournament.uma);
      setEditableRules(getTournamentRules(tournament));
    }, 0);

    return () => window.clearTimeout(timer);
  }, [tournament]);

  function saveTournamentSettings() {
    if (!tournament || !editableName.trim()) {
      return;
    }

    upsertTournament({
      ...tournament,
      name: editableName.trim(),
      uma: editableUma,
      rules: normalizeTournamentRules(editableRules),
    });
    setMessage(t("saved", language));
  }

  function addPlayer() {
    if (!tournament || !newPlayerName.trim()) {
      return;
    }

    upsertTournament({
      ...tournament,
      players: [
        ...tournament.players,
        { id: nanoid(), name: newPlayerName.trim() },
      ],
    });
    setNewPlayerName("");
    setMessage(t("saved", language));
  }

  function updatePlayerName(playerId: string, name: string) {
    if (!tournament) {
      return;
    }

    const nextPlayers = tournament.players.map((player) =>
      player.id === playerId ? { ...player, name } : player
    );
    const nextGames = tournament.games.map((game) => ({
      ...game,
      seats: seatWinds.reduce(
        (seats, seat) => ({
          ...seats,
          [seat]:
            game.seats[seat].id === playerId
              ? { ...game.seats[seat], name }
              : game.seats[seat],
        }),
        {} as Game["seats"]
      ),
      finalResults: game.finalResults?.map((result) =>
        result.playerId === playerId ? { ...result, playerName: name } : result
      ),
    }));

    upsertTournament({
      ...tournament,
      players: nextPlayers,
      games: nextGames,
    });
  }

  function deletePlayer(playerId: string) {
    if (!tournament) {
      return;
    }

    if (tournament.players.length <= 4) {
      setMessage(t("cannotDeleteToFewerThanFour", language));
      return;
    }

    upsertTournament({
      ...tournament,
      players: tournament.players.filter((player) => player.id !== playerId),
    });
    setMessage(t("deleted", language));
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
              {t("tournamentSettings", language)}
            </h1>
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
            {t("tournamentSettings", language)}
          </h2>
          <label className="mt-4 block text-sm font-medium">
            {t("tournamentName", language)}
            <input
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2"
              value={editableName}
              onChange={(event) => setEditableName(event.target.value)}
            />
          </label>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(["first", "second", "third", "fourth"] as const).map((place) => (
              <label className="text-sm font-medium" key={place}>
                {t(place, language)}
                <input
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-2"
                  type="number"
                  defaultValue={editableUma[place]}
                  onChange={(event) =>
                    setEditableUma((current) => ({
                      ...current,
                      [place]: Number(event.target.value),
                    }))
                  }
                />
              </label>
            ))}
          </div>
          <button
            className="mt-4 rounded bg-emerald-800 px-4 py-2 font-semibold text-white transition hover:bg-emerald-700"
            onClick={saveTournamentSettings}
          >
            {t("saveChanges", language)}
          </button>
        </section>

        <RuleSettings
          language={language}
          rules={editableRules}
          setRules={setEditableRules}
        />

        <section className="rounded border border-stone-300 bg-white p-4 shadow-sm">
          <h2 className="text-xl font-semibold">{t("roster", language)}</h2>
          <div className="mt-4 grid gap-3">
            {tournament.players.map((player) => (
              <div className="grid gap-2 sm:grid-cols-[1fr_auto]" key={player.id}>
                <input
                  className="rounded border border-stone-300 px-3 py-2"
                  value={player.name}
                  onChange={(event) =>
                    updatePlayerName(player.id, event.target.value)
                  }
                />
                <button
                  className="rounded border border-rose-300 px-2 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                  onClick={() => deletePlayer(player.id)}
                  type="button"
                >
                  {t("removePlayer", language)}
                </button>
              </div>
            ))}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
            <input
              className="rounded border border-stone-300 px-3 py-2"
              placeholder={t("player", language)}
              value={newPlayerName}
              onChange={(event) => setNewPlayerName(event.target.value)}
            />
            <button
              className="rounded border border-emerald-800 px-4 py-2 font-semibold text-emerald-800 transition hover:bg-emerald-50"
              onClick={addPlayer}
              type="button"
            >
              {t("addPlayer", language)}
            </button>
          </div>
        </section>
      </section>
    </main>
  );
}

function RuleSettings({
  language,
  rules,
  setRules,
}: {
  language: Language;
  rules: TournamentRules;
  setRules: (rules: TournamentRules) => void;
}) {
  function updateRules(nextRules: TournamentRules) {
    setRules(normalizeTournamentRules(nextRules));
  }

  return (
    <section className="rounded border border-stone-300 bg-white p-4 shadow-sm">
      <h2 className="text-xl font-semibold">{t("rules", language)}</h2>
      <div className="mt-4 grid gap-3">
        <label className="flex items-center justify-between gap-3 text-sm font-medium">
          {t("kiriageMangan", language)}
          <input
            checked={rules.kiriageMangan}
            onChange={(event) =>
              updateRules({ ...rules, kiriageMangan: event.target.checked })
            }
            type="checkbox"
          />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm font-medium">
          {t("useOka", language)}
          <input
            checked={rules.useOka}
            onChange={(event) =>
              updateRules({ ...rules, useOka: event.target.checked })
            }
            type="checkbox"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm font-medium">
            {t("startingScore", language)}
            <input
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2"
              type="number"
              value={rules.startingScore}
              onChange={(event) =>
                updateRules({
                  ...rules,
                  startingScore: Number(event.target.value),
                })
              }
            />
          </label>
          <label className="text-sm font-medium">
            {t("returnScore", language)}
            <input
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2 disabled:bg-stone-100 disabled:text-slate-500"
              disabled={!rules.useOka}
              type="number"
              value={rules.useOka ? rules.returnScore : rules.startingScore}
              onChange={(event) =>
                updateRules({
                  ...rules,
                  returnScore: Number(event.target.value),
                })
              }
            />
          </label>
        </div>
        <label className="text-sm font-medium">
          {t("umaTieMode", language)}
          <select
            className="mt-1 w-full rounded border border-stone-300 px-3 py-2"
            value={rules.umaTieMode}
            onChange={(event) =>
              updateRules({
                ...rules,
                umaTieMode: event.target.value as TournamentRules["umaTieMode"],
              })
            }
          >
            <option value="seatOrder">{t("seatOrderTie", language)}</option>
            <option value="split">{t("splitUmaTie", language)}</option>
          </select>
        </label>
      </div>
    </section>
  );
}
