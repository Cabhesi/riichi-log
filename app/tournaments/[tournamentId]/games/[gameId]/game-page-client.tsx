"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  calculateExhaustiveDraw,
  calculateFinalResults,
  calculateRonHand,
  calculateTsumoHand,
  defaultRules,
  rotateDealer,
  seatWinds,
  type WinType,
  type SeatWind,
} from "@/lib/scoring";
import {
  fuOptions,
  hanOptions,
  languageLabels,
  t,
  type Language,
} from "@/lib/i18n";
import {
  formatRoundLabel,
  getTournamentRules,
  getNextRound,
  seatLabels,
  type Game,
  type Tournament,
} from "@/lib/tournament";
import { useTournamentStore } from "@/lib/useTournamentStore";
import { GameDetails, GameScoreboard } from "@/app/components/game-scoreboard";
import { nanoid } from "nanoid";

export default function GamePageClient({
  tournamentId,
  gameId,
}: {
  tournamentId: string;
  gameId: string;
}) {
  const { hasLoaded, tournaments, upsertTournament } = useTournamentStore();
  const [language, setLanguage] = useState<Language>("zh");
  const [winType, setWinType] = useState<WinType>("ron");
  const [winnerSeat, setWinnerSeat] = useState<SeatWind>("east");
  const [loserSeat, setLoserSeat] = useState<SeatWind>("south");
  const [hanValue, setHanValue] = useState("1");
  const [fu, setFu] = useState(30);
  const [riichiSeats, setRiichiSeats] = useState<SeatWind[]>([]);
  const [tenpaiSeats, setTenpaiSeats] = useState<SeatWind[]>([]);
  const [viewerSeat, setViewerSeat] = useState<SeatWind>("south");
  const [message, setMessage] = useState("");
  const [copyNotice, setCopyNotice] = useState("");
  const tournament = tournaments.find((item) => item.id === tournamentId);
  const game = tournament?.games.find((item) => item.id === gameId);
  const tournamentRules = tournament ? getTournamentRules(tournament) : null;
  const riichiSticks = game?.riichiSticks ?? 0;
  const currentRoundWind = game?.roundWind ?? "east";
  const currentRoundNumber = game?.roundNumber ?? 1;
  const isYakuman = hanValue === "yakuman";
  const han = isYakuman ? 13 : Number(hanValue);
  const yakumanCount = isYakuman ? 1 : 0;

  useEffect(() => {
    if (!tournament || !game) {
      return;
    }

    const snapshot = {
      game,
      tournamentName: tournament.name,
    };

    void fetch(`/api/live/${game.id}`, {
      body: JSON.stringify(snapshot),
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      method: "POST",
    }).catch(() => {
      // Local play should continue even if the spectator stream is unavailable.
    });
  }, [game, tournament]);

  function saveGame(nextGame: Game, nextTournament: Tournament) {
    upsertTournament({
      ...nextTournament,
      games: nextTournament.games.map((item) =>
        item.id === nextGame.id ? nextGame : item
      ),
    });
  }

  function recordHand() {
    if (!tournament || !game || game.status === "finished") {
      return;
    }

    if (winType === "ron" && winnerSeat === loserSeat) {
      setMessage(t("samePlayerError", language));
      return;
    }

    const activeRiichiSticks = riichiSticks;
    const previousScores = refundRiichiScores(game.scores, riichiSeats);
    const result =
      winType === "ron"
        ? calculateRonHand({
            scores: game.scores,
            han,
            fu,
            yakumanCount,
            winnerSeat,
            loserSeat,
            honba: game.honba,
            riichiSticks: activeRiichiSticks,
            rules: {
              ...defaultRules,
              kiriageMangan: tournamentRules?.kiriageMangan ?? true,
            },
          })
        : calculateTsumoHand({
            scores: game.scores,
            han,
            fu,
            yakumanCount,
            winnerSeat,
            honba: game.honba,
            riichiSticks: activeRiichiSticks,
            rules: {
              ...defaultRules,
              kiriageMangan: tournamentRules?.kiriageMangan ?? true,
            },
          });
    const dealerContinues = winnerSeat === game.dealer;
    const nextRound = dealerContinues
      ? { roundWind: currentRoundWind, roundNumber: currentRoundNumber }
      : getNextRound(currentRoundWind, currentRoundNumber);
    const nextGame: Game = {
      ...game,
      scores: result.nextScores,
      dealer: dealerContinues ? game.dealer : rotateDealer(game.dealer),
      roundWind: nextRound.roundWind,
      roundNumber: nextRound.roundNumber,
      honba: dealerContinues ? game.honba + 1 : 0,
      riichiSticks: 0,
      hands: [
        {
          id: nanoid(),
          outcome: winType,
          handNumber: game.hands.length + 1,
          roundWind: currentRoundWind,
          roundNumber: currentRoundNumber,
          honba: game.honba,
          riichiSticks: activeRiichiSticks,
          winnerSeat,
          loserSeat: winType === "ron" ? loserSeat : undefined,
          han,
          fu,
          yakumanCount,
          payment: result.score.payments.winnerReceives,
          deltas: result.deltas,
          previousScores,
          previousDealer: game.dealer,
          previousRoundWind: currentRoundWind,
          previousRoundNumber: currentRoundNumber,
          previousHonba: game.honba,
          previousRiichiSticks: riichiSticks,
        },
        ...game.hands,
      ],
    };

    saveGame(nextGame, tournament);
    setRiichiSeats([]);
    setMessage(
      winType === "ron"
        ? `${game.seats[winnerSeat].name} ${t("winner", language)} / ${
            game.seats[loserSeat].name
          } ${t("dealtIn", language)}`
        : `${game.seats[winnerSeat].name} ${t("tsumo", language)}`
    );
  }

  function recordTenpaiRyuukyoku() {
    if (!tournament || !game || game.status === "finished") {
      return;
    }

    const activeRiichiSticks = riichiSticks;
    const previousScores = refundRiichiScores(game.scores, riichiSeats);
    const result = calculateExhaustiveDraw({
      scores: game.scores,
      tenpaiSeats,
    });
    const dealerTenpai = tenpaiSeats.includes(game.dealer);
    const nextRound = dealerTenpai
      ? { roundWind: currentRoundWind, roundNumber: currentRoundNumber }
      : getNextRound(currentRoundWind, currentRoundNumber);
    const nextGame: Game = {
      ...game,
      scores: result.nextScores,
      dealer: dealerTenpai ? game.dealer : rotateDealer(game.dealer),
      roundWind: nextRound.roundWind,
      roundNumber: nextRound.roundNumber,
      honba: game.honba + 1,
      riichiSticks: activeRiichiSticks,
      hands: [
        {
          id: nanoid(),
          outcome: "ryuukyoku",
          handNumber: game.hands.length + 1,
          roundWind: currentRoundWind,
          roundNumber: currentRoundNumber,
          honba: game.honba,
          riichiSticks: activeRiichiSticks,
          tenpaiSeats,
          han: 0,
          fu: 0,
          yakumanCount: 0,
          payment: 0,
          deltas: result.deltas,
          previousScores,
          previousDealer: game.dealer,
          previousRoundWind: currentRoundWind,
          previousRoundNumber: currentRoundNumber,
          previousHonba: game.honba,
          previousRiichiSticks: riichiSticks,
        },
        ...game.hands,
      ],
    };

    saveGame(nextGame, tournament);
    setRiichiSeats([]);
    setTenpaiSeats([]);
    setMessage(t("tenpaiRyuukyoku", language));
  }

  function undoLastHand() {
    if (!tournament || !game || game.status === "finished" || !game.hands[0]) {
      return;
    }

    const scrollPosition = { left: window.scrollX, top: window.scrollY };
    const [lastHand, ...remainingHands] = game.hands;
    const nextGame: Game = {
      ...game,
      scores: lastHand.previousScores,
      dealer: lastHand.previousDealer,
      roundWind: lastHand.previousRoundWind,
      roundNumber: lastHand.previousRoundNumber,
      honba: lastHand.previousHonba,
      riichiSticks: lastHand.previousRiichiSticks,
      hands: remainingHands,
    };

    saveGame(nextGame, tournament);
    setRiichiSeats([]);
    setMessage(t("undone", language));
    window.requestAnimationFrame(() => {
      window.scrollTo(scrollPosition);
    });
  }

  function finishGame() {
    if (!tournament || !game) {
      return;
    }

    const finalResults = calculateFinalResults({
      finalScores: seatWinds.map((seat) => ({
        playerId: game.seats[seat].id,
        playerName: game.seats[seat].name,
        rawScore: game.scores[seat],
      })),
      uma: tournament.uma,
      returnScore: tournamentRules?.returnScore,
      startingScore: tournamentRules?.startingScore,
      umaTieMode: tournamentRules?.umaTieMode,
      useOka: tournamentRules?.useOka,
    });
    const nextGame: Game = {
      ...game,
      status: "finished",
      finalResults,
    };

    saveGame(nextGame, tournament);
    setMessage(t("gameEnded", language));
  }

  function toggleRiichiSeat(seat: SeatWind) {
    if (!tournament || !game || game.status === "finished") {
      return;
    }

    const alreadyDeclared = riichiSeats.includes(seat);

    // if (!alreadyDeclared && game.scores[seat] < 1000) {
    //   return;
    // }

    const nextRiichiSeats = alreadyDeclared
      ? riichiSeats.filter((item) => item !== seat)
      : [...riichiSeats, seat];
    const nextGame: Game = {
      ...game,
      riichiSticks: game.riichiSticks + (alreadyDeclared ? -1 : 1),
      scores: {
        ...game.scores,
        [seat]: game.scores[seat] + (alreadyDeclared ? 1000 : -1000),
      },
    };

    setRiichiSeats(nextRiichiSeats);
    saveGame(nextGame, tournament);
  }

  async function copySpectatorLink() {
    if (!game) {
      return;
    }

    await copyToClipboard(getAbsoluteUrl(`/watch/${game.id}`));
    setCopyNotice(t("copied", language));
    window.setTimeout(() => setCopyNotice(""), 1800);
  }

  if (!hasLoaded) {
    return <main className="min-h-screen bg-[#10131a]" />;
  }

  if (!tournament || !game) {
    return (
      <main className="min-h-screen bg-[#10131a] px-5 py-8 text-slate-100">
        <div className="mx-auto max-w-3xl rounded border border-cyan-300/20 bg-white/8 p-8 text-center">
          <p>{t("missingGame", language)}</p>
          <Link className="mt-4 inline-block font-semibold text-cyan-200" href="/">
            {t("backHome", language)}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#10131a] text-slate-100">
      <section className="mx-auto flex w-full max-w-[1500px] flex-col gap-6 px-5 py-6 lg:px-8">
        <header className="flex flex-col justify-between gap-4 border-b border-cyan-300/15 pb-5 lg:flex-row lg:items-end">
          <div>
            <Link
              className="text-sm font-semibold text-cyan-200"
              href={`/tournaments/${tournament.id}`}
            >
              {t("backTournament", language)}
            </Link>
            <h1 className="mt-2 text-4xl font-bold tracking-normal">
              {tournament.name} / {game.name}
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              {formatRoundLabel(currentRoundWind, currentRoundNumber, language)} /{" "}
              {t("dealer", language)} {seatLabels[game.dealer][language]} /{" "}
              {game.honba} {t("honba", language)}
            </p>
          </div>

          <select
            className="w-fit rounded border border-cyan-300/20 bg-[#161b25] px-3 py-2 text-slate-100"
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

        <div className="grid min-w-0 gap-6 2xl:grid-cols-[minmax(760px,1fr)_minmax(420px,520px)]">
          <section className="min-w-0 rounded border border-cyan-300/15 bg-white/[0.06] p-4 shadow-[0_18px_60px_rgba(0,0,0,0.22)]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <label className="text-sm font-medium text-slate-300">
                {t("viewpoint", language)}
                <select
                  className="ml-2 rounded border border-cyan-300/15 bg-[#0f141d] px-3 py-2 text-slate-100"
                  value={viewerSeat}
                  onChange={(event) => setViewerSeat(event.target.value as SeatWind)}
                >
                  {seatWinds.map((seat) => (
                    <option key={seat} value={seat}>
                      {game.seats[seat].name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  className="rounded border border-amber-200/40 px-3 py-2 text-sm font-semibold text-amber-100 transition hover:bg-amber-200/10 disabled:cursor-not-allowed disabled:border-slate-600 disabled:text-slate-500"
                  disabled={game.status === "finished" || !game.hands.length}
                  onClick={undoLastHand}
                  type="button"
                >
                  {t("undoRecord", language)}
                </button>
                <div className="group relative w-32">
                  <Link
                    className="block w-full rounded border border-cyan-300/20 px-3 py-2 text-center text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/10"
                    href={`/watch/${game.id}`}
                    target="_blank"
                  >
                    {t("spectatorLink", language)}
                  </Link>
                  <div
                    className="pointer-events-none absolute right-0 top-full z-20 max-h-0 w-full overflow-hidden rounded-b border border-t-0 border-cyan-300/15 bg-[#111722] opacity-0 shadow-lg transition-[max-height,opacity] duration-150 group-hover:pointer-events-auto group-hover:max-h-12 group-hover:opacity-100"
                  >
                    <button
                      className="block w-full truncate px-3 py-2 text-center text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/10"
                      onClick={copySpectatorLink}
                      type="button"
                    >
                      {t("copySpectatorLink", language)}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {copyNotice ? (
              <p className="mb-4 rounded border border-emerald-300/30 bg-emerald-300/10 px-3 py-2 text-sm font-semibold text-emerald-100">
                {copyNotice}
              </p>
            ) : null}

            <GameScoreboard
              game={game}
              language={language}
              onToggleRiichiSeat={
                game.status === "finished" ? undefined : toggleRiichiSeat
              }
              riichiSeats={riichiSeats}
              riichiSticks={riichiSticks}
              viewerSeat={viewerSeat}
            />

            <div className="mt-5 grid gap-4">
              <section className="rounded border border-cyan-300/15 bg-[#151a23] p-4">
                <h2 className="text-sm font-semibold text-cyan-100">
                  {t("winEntry", language)}
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-4">
                  <label className="text-sm font-medium text-slate-300">
                    {t("winType", language)}
                    <select
                      className="mt-1 w-full rounded border border-cyan-300/15 bg-[#0f141d] px-3 py-2 text-slate-100"
                      value={winType}
                      onChange={(event) =>
                        setWinType(event.target.value as WinType)
                      }
                      disabled={game.status === "finished"}
                    >
                      <option value="ron">{t("ron", language)}</option>
                      <option value="tsumo">{t("tsumo", language)}</option>
                    </select>
                  </label>

                  <label className="text-sm font-medium text-slate-300">
                    {t("winner", language)}
                    <select
                      className="mt-1 w-full rounded border border-cyan-300/15 bg-[#0f141d] px-3 py-2 text-slate-100"
                      value={winnerSeat}
                      onChange={(event) =>
                        setWinnerSeat(event.target.value as SeatWind)
                      }
                      disabled={game.status === "finished"}
                    >
                      {seatWinds.map((seat) => (
                        <option key={seat} value={seat}>
                          {game.seats[seat].name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-sm font-medium text-slate-300">
                    {t("dealtIn", language)}
                    <select
                      className="mt-1 w-full rounded border border-cyan-300/15 bg-[#0f141d] px-3 py-2 text-slate-100"
                      value={loserSeat}
                      onChange={(event) =>
                        setLoserSeat(event.target.value as SeatWind)
                      }
                      disabled={game.status === "finished" || winType === "tsumo"}
                    >
                      {seatWinds.map((seat) => (
                        <option key={seat} value={seat}>
                          {game.seats[seat].name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-sm font-medium text-slate-300">
                    {t("han", language)}
                    <select
                      className="mt-1 w-full rounded border border-cyan-300/15 bg-[#0f141d] px-3 py-2 text-slate-100"
                      value={hanValue}
                      onChange={(event) => setHanValue(event.target.value)}
                      disabled={game.status === "finished"}
                    >
                      {hanOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label[language]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-sm font-medium text-slate-300">
                    {t("fu", language)}
                    <select
                      className="mt-1 w-full rounded border border-cyan-300/15 bg-[#0f141d] px-3 py-2 text-slate-100 disabled:text-slate-500"
                      value={fu}
                      onChange={(event) => setFu(Number(event.target.value))}
                      disabled={game.status === "finished" || isYakuman}
                    >
                      {fuOptions.map((option) => (
                        <option key={option} value={option}>
                          {formatFu(option)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <button
                  className="mt-3 rounded bg-cyan-300 px-4 py-2 font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300"
                  disabled={game.status === "finished"}
                  onClick={recordHand}
                >
                  {t("recordHand", language)}
                </button>
              </section>

              <section className="rounded border border-cyan-300/15 bg-[#151a23] p-4">
                <h2 className="text-sm font-semibold text-cyan-100">
                  {t("drawEntry", language)}
                </h2>
                <p className="mt-2 text-sm font-medium text-slate-300">
                  {t("tenpaiPlayers", language)}
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-4">
                  {seatWinds.map((seat) => {
                    const isSelected = tenpaiSeats.includes(seat);

                    return (
                      <button
                        className={`rounded border px-3 py-3 text-left transition disabled:cursor-not-allowed ${
                          isSelected
                            ? "border-emerald-300/70 bg-emerald-300/15 text-emerald-100 shadow-[0_0_0_1px_rgba(110,231,183,0.25)]"
                            : "border-cyan-300/15 bg-[#0f141d] text-slate-300 hover:border-cyan-300/35"
                        }`}
                        disabled={game.status === "finished"}
                        key={seat}
                        onClick={() =>
                          setTenpaiSeats((current) =>
                            current.includes(seat)
                              ? current.filter((item) => item !== seat)
                              : [...current, seat]
                          )
                        }
                        type="button"
                      >
                        <span className="block truncate font-semibold">
                          {game.seats[seat].name}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <button
                  className="mt-3 rounded border border-emerald-200/40 px-4 py-2 font-semibold text-emerald-100 transition hover:bg-emerald-200/10 disabled:cursor-not-allowed disabled:border-slate-600 disabled:text-slate-500"
                  disabled={game.status === "finished"}
                  onClick={recordTenpaiRyuukyoku}
                >
                  {t("tenpaiRyuukyoku", language)}
                </button>
              </section>

              <div className="flex flex-wrap gap-2">
                <button
                  className="rounded border border-amber-200/40 px-4 py-2 font-semibold text-amber-100 transition hover:bg-amber-200/10 disabled:cursor-not-allowed disabled:border-slate-600 disabled:text-slate-500"
                  disabled={game.status === "finished" || !game.hands.length}
                  onClick={undoLastHand}
                >
                  {t("undoRecord", language)}
                </button>
                <button
                  className="rounded border border-amber-200/40 px-4 py-2 font-semibold text-amber-100 transition hover:bg-amber-200/10 disabled:cursor-not-allowed disabled:border-slate-600 disabled:text-slate-500"
                  disabled={game.status === "finished"}
                  onClick={finishGame}
                >
                  {t("endGame", language)}
                </button>
              </div>
            </div>

            {message ? (
              <p className="mt-3 rounded border border-cyan-300/25 bg-cyan-300/10 px-3 py-2 text-sm text-cyan-100">
                {message}
              </p>
            ) : null}
          </section>

          <GameDetails game={game} language={language} />
        </div>
      </section>
    </main>
  );
}

function refundRiichiScores(
  scores: Record<SeatWind, number>,
  riichiSeats: SeatWind[]
): Record<SeatWind, number> {
  return seatWinds.reduce(
    (nextScores, seat) => ({
      ...nextScores,
      [seat]: scores[seat] + (riichiSeats.includes(seat) ? 1000 : 0),
    }),
    {} as Record<SeatWind, number>
  );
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

function formatFu(fu: number): string {
  return String(fu);
}
