"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { defaultUma, type UmaSettings } from "@/lib/scoring";
import { languageLabels, t, type Language } from "@/lib/i18n";
import { useTournamentStore } from "@/lib/useTournamentStore";
import {
  defaultTournamentRules,
  normalizeTournamentRules,
  type Tournament,
  type TournamentRules,
} from "@/lib/tournament";
import { nanoid } from 'nanoid';

export default function Home() {
  const router = useRouter();
  const { setTournaments, tournaments, upsertTournament } = useTournamentStore();
  const [language, setLanguage] = useState<Language>("zh");
  const [tournamentName, setTournamentName] = useState("比赛");
  const [playerNames, setPlayerNames] = useState([
    "玩家 1",
    "玩家 2",
    "玩家 3",
    "玩家 4",
  ]);
  const [uma, setUma] = useState<UmaSettings>(defaultUma);
  const [rules, setRules] = useState<TournamentRules>(defaultTournamentRules);
  const [message, setMessage] = useState("");

  function createTournament() {
    const cleanNames = playerNames.map((name) => name.trim()).filter(Boolean);

    if (!tournamentName.trim() || cleanNames.length < 4) {
      setMessage(t("createError", language));
      return;
    }
    
    console.log("", tournamentName, cleanNames, uma, rules);

    const tournament: Tournament = {
      id: nanoid(),
      name: tournamentName.trim(),
      players: cleanNames.map((name) => ({ id: nanoid(), name })),
      uma,
      rules: normalizeTournamentRules(rules),
      games: [],
      createdAt: new Date().toISOString(),
    };

    upsertTournament(tournament);
    setMessage(t("created", language));
    router.push(`/tournaments/${tournament.id}`);
  }

  function deleteTournament(tournamentId: string) {
    if (!window.confirm(t("confirmDeleteTournament", language))) {
      return;
    }

    setTournaments((current) =>
      current.filter((tournament) => tournament.id !== tournamentId)
    );
    setMessage(t("deleted", language));
  }

  return (
    <main className="min-h-screen bg-[#f5f1e8] text-slate-950">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-6 lg:px-8">
        <Header language={language} setLanguage={setLanguage} />

        <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
          <section className="rounded border border-stone-300 bg-white p-4 shadow-sm">
            <h2 className="text-xl font-semibold">
              {t("createTournament", language)}
            </h2>

            <label className="mt-4 block text-sm font-medium">
              {t("tournamentName", language)}
              <input
                className="mt-1 w-full rounded border border-stone-300 px-3 py-2"
                value={tournamentName}
                onChange={(event) => setTournamentName(event.target.value)}
              />
            </label>

            <div className="mt-4 grid gap-3">
              {playerNames.map((name, index) => (
                <div className="grid gap-2 sm:grid-cols-[1fr_auto]" key={index}>
                  <label className="block text-sm font-medium">
                    {t("player", language)} {index + 1}
                    <input
                      className="mt-1 w-full rounded border border-stone-300 px-3 py-2"
                      value={name}
                      onChange={(event) =>
                        setPlayerNames((current) =>
                          current.map((playerName, playerIndex) =>
                            playerIndex === index
                              ? event.target.value
                              : playerName
                          )
                        )
                      }
                    />
                  </label>
                  <button
                    className="self-end rounded border border-stone-300 px-2 py-1 text-xs font-semibold text-slate-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:text-slate-300"
                    disabled={playerNames.length <= 4}
                    onClick={() =>
                      setPlayerNames((current) =>
                        current.filter((_, playerIndex) => playerIndex !== index)
                      )
                    }
                    type="button"
                  >
                    {t("removePlayer", language)}
                  </button>
                </div>
              ))}
            </div>

            <button
              className="mt-3 w-full rounded border border-emerald-800 px-4 py-2 font-semibold text-emerald-800 transition hover:bg-emerald-50"
              onClick={() =>
                setPlayerNames((current) => [
                  ...current,
                  `${t("player", language)} ${current.length + 1}`,
                ])
              }
              type="button"
            >
              {t("addPlayer", language)}
            </button>

            <div className="mt-4">
              <p className="text-sm font-semibold">{t("umaPoints", language)}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(["first", "second", "third", "fourth"] as const).map(
                  (place) => (
                    <label className="text-sm font-medium" key={place}>
                      {t(place, language)}
                      <input
                        className="mt-1 w-full rounded border border-stone-300 px-3 py-2"
                        type="number"
                        value={uma[place]}
                        onChange={(event) =>
                          setUma((current) => ({
                            ...current,
                            [place]: Number(event.target.value),
                          }))
                        }
                      />
                    </label>
                  )
                )}
              </div>
            </div>

            <RuleSettings
              language={language}
              rules={rules}
              setRules={setRules}
            />

            <button
              className="mt-4 w-full rounded bg-emerald-800 px-4 py-2 font-semibold text-white transition hover:bg-emerald-700"
              onClick={createTournament}
            >
              {t("createTournament", language)}
            </button>

            {message ? (
              <p className="mt-3 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                {message}
              </p>
            ) : null}
          </section>

          <section className="rounded border border-stone-300 bg-white p-4 shadow-sm">
            <h2 className="text-xl font-semibold">
              {t("existingTournaments", language)}
            </h2>
            <div className="mt-4 grid gap-3">
              {tournaments.length ? (
                tournaments.map((tournament) => (
                  <div
                    className="grid gap-2 rounded border border-stone-300 px-4 py-3 transition hover:border-emerald-800 hover:bg-emerald-50 sm:grid-cols-[1fr_auto]"
                    key={tournament.id}
                  >
                    <Link
                      className="min-w-0"
                      href={`/tournaments/${tournament.id}`}
                    >
                      <span className="block truncate font-semibold">
                        {tournament.name}
                      </span>
                      <span className="text-sm text-slate-500">
                        {tournament.players.length} {t("player", language)} /{" "}
                        {tournament.games.length} {t("games", language)}
                      </span>
                    </Link>
                    <div className="flex items-center gap-3">
                      <Link
                        className="font-semibold text-emerald-800"
                        href={`/tournaments/${tournament.id}`}
                      >
                        {t("open", language)}
                      </Link>
                      <button
                        className="rounded border border-rose-300 px-2 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                        onClick={() => deleteTournament(tournament.id)}
                        type="button"
                      >
                        {t("deleteTournament", language)}
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="rounded border border-dashed border-stone-300 p-8 text-center text-slate-500">
                  {t("noTournament", language)}
                </p>
              )}
            </div>
          </section>
        </div>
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
    <div className="mt-4 rounded border border-stone-200 bg-stone-50 p-3">
      <p className="text-sm font-semibold">{t("rules", language)}</p>
      <div className="mt-3 grid gap-3">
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
    </div>
  );
}

function Header({
  language,
  setLanguage,
}: {
  language: Language;
  setLanguage: (language: Language) => void;
}) {
  return (
    <header className="flex flex-col justify-between gap-4 border-b border-stone-300 pb-5 lg:flex-row lg:items-end">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-800">
          {t("appName", language)}
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-normal text-slate-950">
          {t("homeTitle", language)}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {t("savedLocally", language)}
        </p>
      </div>

      <select
        className="w-fit rounded border border-stone-300 bg-white px-3 py-2"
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
  );
}
