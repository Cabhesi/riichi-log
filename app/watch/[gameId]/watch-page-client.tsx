"use client";

import { useEffect, useState } from "react";
import { languageLabels, t, type Language } from "@/lib/i18n";
import {
  formatRoundLabel,
  type Game,
} from "@/lib/tournament";
import { seatWinds, type SeatWind } from "@/lib/scoring";
import { GameDetails, GameScoreboard } from "@/app/components/game-scoreboard";

type LiveSnapshot = {
  game: Game;
  tournamentName: string;
  updatedAt: number;
};

export default function WatchPageClient({ gameId }: { gameId: string }) {
  const [language, setLanguage] = useState<Language>("zh");
  const [snapshot, setSnapshot] = useState<LiveSnapshot | null>(null);
  const [viewerSeat, setViewerSeat] = useState<SeatWind>("south");

  useEffect(() => {
    const source = new EventSource(`/api/live/${gameId}`);

    source.onmessage = (event) => {
      setSnapshot(JSON.parse(event.data) as LiveSnapshot);
    };

    return () => source.close();
  }, [gameId]);

  const game = snapshot?.game;

  return (
    <main className="min-h-screen bg-[#10131a] px-4 py-5 text-slate-100">
      <section className="mx-auto flex w-full max-w-[1500px] flex-col gap-5">
        <header className="flex items-start justify-between gap-3 border-b border-cyan-300/15 pb-4">
          <div>
            <p className="text-sm font-semibold text-cyan-200">
              {t("spectatorView", language)}
            </p>
            <h1 className="mt-1 text-2xl font-black">
              {snapshot?.tournamentName ?? "Riichi Log"}
            </h1>
            {game ? (
              <p className="mt-1 text-sm text-slate-400">
                {formatRoundLabel(
                  game.roundWind ?? "east",
                  game.roundNumber ?? 1,
                  language
                )}{" "}
                / {game.honba}
                {t("honba", language)} / {t("dealer", language)}{" "}
                {game.seats[game.dealer].name}
              </p>
            ) : null}
          </div>

          <select
            className="rounded border border-cyan-300/20 bg-[#161b25] px-3 py-2 text-slate-100"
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

        {game ? (
          <>
            <div className="flex justify-end">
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
            </div>

            <div className="grid min-w-0 gap-6 2xl:grid-cols-[minmax(760px,1fr)_minmax(420px,520px)]">
              <section className="min-w-0 rounded border border-cyan-300/15 bg-white/[0.06] p-4 shadow-[0_18px_60px_rgba(0,0,0,0.22)]">
                <GameScoreboard
                  game={game}
                  language={language}
                  riichiSticks={game.riichiSticks ?? 0}
                  viewerSeat={viewerSeat}
                />
              </section>
              <GameDetails game={game} language={language} />
            </div>
          </>
        ) : (
          <p className="rounded border border-cyan-300/15 bg-white/[0.06] p-8 text-center text-slate-400">
            {t("waitingForScores", language)}
          </p>
        )}
      </section>
    </main>
  );
}
