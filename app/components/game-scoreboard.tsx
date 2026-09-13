import { t, type Language } from "@/lib/i18n";
import { seatWinds, type SeatWind } from "@/lib/scoring";
import {
  formatPoints,
  formatRoundLabel,
  seatLabels,
  type Game,
} from "@/lib/tournament";

export function GameScoreboard({
  game,
  language,
  onToggleRiichiSeat,
  riichiSticks,
  riichiSeats = [],
  viewerSeat,
}: {
  game: Game;
  language: Language;
  onToggleRiichiSeat?: (seat: SeatWind) => void;
  riichiSticks: number;
  riichiSeats?: SeatWind[];
  viewerSeat: SeatWind;
}) {
  const roundWind = game.roundWind ?? "east";
  const roundNumber = game.roundNumber ?? 1;

  return (
    <div className="mx-auto grid aspect-square w-full max-w-[720px] grid-cols-3 grid-rows-3 gap-3 rounded border border-cyan-300/15 bg-[#0f141d] p-4 shadow-[0_20px_70px_rgba(0,0,0,0.35)]">
      <div className="relative col-start-2 row-start-2 flex items-center justify-center rounded border border-cyan-300/20 bg-[#151c27] shadow-inner">
        <WindCompass
          dealer={game.dealer}
          language={language}
          viewerSeat={viewerSeat}
        />
        <div className="relative z-10 text-center">
          <p className="text-sm font-semibold text-slate-400">
            {formatRoundLabel(roundWind, roundNumber, language)}
          </p>
          <p className="text-4xl font-black text-cyan-100">
            {game.honba} {t("honba", language)}
          </p>
          <div className="mt-3 flex items-center justify-center gap-2 text-cyan-100">
            <span
              aria-hidden="true"
              className="relative inline-block h-3 w-10 rounded-full border border-cyan-200/40 bg-cyan-100/80 shadow-[0_0_16px_rgba(165,243,252,0.22)] after:absolute after:left-1/2 after:top-1/2 after:h-1.5 after:w-1.5 after:-translate-x-1/2 after:-translate-y-1/2 after:rounded-full after:bg-rose-500"
            />
            <span className="text-lg font-black">{riichiSticks}</span>
          </div>
        </div>
      </div>
      {seatWinds.map((seat) => (
        <SeatBox
          className={getSeatGridClass(seat, viewerSeat)}
          game={game}
          key={seat}
          language={language}
          onToggleRiichiSeat={onToggleRiichiSeat}
          riichiSeats={riichiSeats}
          seat={seat}
        />
      ))}
    </div>
  );
}

export function GameDetails({
  game,
  language,
}: {
  game: Game;
  language: Language;
}) {
  return (
    <aside className="grid min-w-0 gap-4">
      <section className="min-w-0 rounded border border-cyan-300/15 bg-white/[0.06] p-4 shadow-[0_18px_60px_rgba(0,0,0,0.18)]">
        <h2 className="text-xl font-semibold text-cyan-100">
          {t("handLog", language)}
        </h2>
        <div className="mt-3 max-h-80 overflow-auto">
          {game.hands.length ? (
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="sticky top-0 bg-[#111722] text-xs text-slate-400">
                <tr className="border-b border-cyan-300/10">
                  <th className="py-2 pr-3 font-semibold">{t("round", language)}</th>
                  <th className="py-2 pr-3 font-semibold">
                    {t("winner", language)}
                  </th>
                  <th className="py-2 pr-3 font-semibold">
                    {t("dealtIn", language)}
                  </th>
                  <th className="py-2 pr-3 font-semibold">
                    {t("han", language)}
                  </th>
                  <th className="py-2 pr-3 font-semibold">{t("fu", language)}</th>
                  <th className="py-2 pr-3 text-right font-semibold">
                    {t("basePayment", language)}
                  </th>
                  <th className="py-2 pr-3 text-right font-semibold">
                    {t("honbaBonus", language)}
                  </th>
                  <th className="py-2 text-right font-semibold">
                    {t("totalPayment", language)}
                  </th>
                </tr>
              </thead>
              <tbody>
                {game.hands.map((hand) => {
                  const honbaBonus = hand.honba * 300;
                  const riichiBonus = (hand.riichiSticks ?? 0) * 1000;
                  const basePayment = hand.payment - honbaBonus - riichiBonus;
                  const isRyuukyoku = hand.outcome === "ryuukyoku";

                  return (
                    <tr
                      className="border-b border-cyan-300/10 text-slate-300"
                      key={hand.id}
                    >
                      <td className="py-2 pr-3 font-semibold text-cyan-200">
                        {formatRoundLabel(
                          hand.roundWind ?? "east",
                          hand.roundNumber ?? hand.handNumber,
                          language
                        )}
                        <span className="ml-1 text-slate-500">
                          {hand.honba}
                          {t("honba", language)}
                        </span>
                      </td>
                      <td className="py-2 pr-3">
                        {isRyuukyoku
                          ? t("ryuukyoku", language)
                          : hand.winnerSeat
                            ? game.seats[hand.winnerSeat].name
                            : "-"}
                      </td>
                      <td className="py-2 pr-3">
                        {isRyuukyoku
                          ? formatTenpaiNames(hand.tenpaiSeats ?? [], game)
                          : hand.loserSeat
                            ? game.seats[hand.loserSeat].name
                            : "-"}
                      </td>
                      <td className="py-2 pr-3">
                        {isRyuukyoku
                          ? "-"
                          : (hand.yakumanCount ?? 0) > 0
                            ? t("yakuman", language)
                            : formatHan(hand.han, language)}
                      </td>
                      <td className="py-2 pr-3">
                        {isRyuukyoku || (hand.yakumanCount ?? 0) > 0
                          ? "-"
                          : formatFu(hand.fu)}
                      </td>
                      <td className="py-2 pr-3 text-right text-slate-100">
                        {isRyuukyoku
                          ? formatDeltaSummary(hand.deltas)
                          : basePayment.toLocaleString()}
                      </td>
                      <td className="py-2 pr-3 text-right text-amber-100">
                        +
                        {(isRyuukyoku
                          ? 0
                          : honbaBonus + riichiBonus
                        ).toLocaleString()}
                      </td>
                      <td className="py-2 text-right font-semibold text-slate-100">
                        {isRyuukyoku ? "-" : hand.payment.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-slate-400">{t("noHands", language)}</p>
          )}
        </div>
      </section>

      <section className="min-w-0 rounded border border-cyan-300/15 bg-white/[0.06] p-4 shadow-[0_18px_60px_rgba(0,0,0,0.18)]">
        <h2 className="text-xl font-semibold text-cyan-100">
          {t("finalResult", language)}
        </h2>
        <div className="mt-3 grid gap-2">
          {game.finalResults ? (
            game.finalResults.map((result) => (
              <div
                className="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded border border-cyan-300/10 bg-[#111722] px-3 py-2 text-sm"
                key={result.playerId}
              >
                <span className="font-semibold text-cyan-200">
                  {result.placement}
                </span>
                <div>
                  <p className="font-semibold text-slate-100">
                    {result.playerName}
                  </p>
                  <p className="text-slate-400">
                    {t("rawScore", language)} {result.rawScore.toLocaleString()} /{" "}
                    {t("umaPoints", language)} {formatPoints(result.uma)} /{" "}
                    {t("oka", language)} {formatPoints(result.oka)}
                  </p>
                </div>
                <span className="text-base font-bold text-slate-100">
                  {formatPoints(result.tournamentPoints)}
                </span>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-400">{t("endGame", language)}</p>
          )}
        </div>
      </section>
    </aside>
  );
}

function WindCompass({
  dealer,
  language,
  viewerSeat,
}: {
  dealer: SeatWind;
  language: Language;
  viewerSeat: SeatWind;
}) {
  return (
    <div className="pointer-events-none absolute inset-3 z-0 text-sm font-black text-cyan-100">
      {seatWinds.map((seat) => {
        const jikaze = getJikaze(seat, dealer);

        return (
          <span
            className={`absolute grid h-7 w-7 place-items-center rounded-full border border-cyan-300/10 bg-[#0f141d]/80 ${getSeatCompassClass(
              seat,
              viewerSeat
            )}`}
            key={seat}
          >
            {seatLabels[jikaze][language]}
          </span>
        );
      })}
    </div>
  );
}

function getSeatGridClass(seat: SeatWind, viewerSeat: SeatWind): string {
  const viewerIndex = seatWinds.indexOf(viewerSeat);
  const seatIndex = seatWinds.indexOf(seat);
  const relative = (seatIndex - viewerIndex + seatWinds.length) % seatWinds.length;

  if (relative === 0) {
    return "col-start-2 row-start-3";
  }

  if (relative === 1) {
    return "col-start-3 row-start-2";
  }

  if (relative === 2) {
    return "col-start-2 row-start-1";
  }

  return "col-start-1 row-start-2";
}

function SeatBox({
  game,
  language,
  onToggleRiichiSeat,
  riichiSeats,
  seat,
  className,
}: {
  game: Game;
  language: Language;
  onToggleRiichiSeat?: (seat: SeatWind) => void;
  riichiSeats: SeatWind[];
  seat: SeatWind;
  className: string;
}) {
  const accent = getSeatAccentClasses(seat);
  const isRiichi = riichiSeats.includes(seat);
  const canDeclareRiichi = true; // game.scores[seat] >= 1000;

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded border ${accent.border} bg-[#171d28] p-3 shadow-[0_10px_28px_rgba(0,0,0,0.24)] ${className}`}
    >
      <div className={`absolute inset-x-0 top-0 h-1 ${accent.bar}`} />
      {game.dealer === seat ? (
        <div className="absolute inset-x-3 bottom-0 text-center">
          <span className="block text-[20px] font-black uppercase tracking-normal text-white/80">
            {t("dealer", language)}
          </span>
          <span className="block h-1 rounded-t bg-white shadow-[0_0_12px_rgba(255,255,255,0.45)]" />
        </div>
      ) : null}
      <div>
        <p className="truncate text-2xl font-black text-slate-100">
          {game.seats[seat].name}
        </p>
        <p className="mt-1 text-[2.625rem] font-black leading-none text-cyan-50">
          {game.scores[seat].toLocaleString()}
        </p>
        <p className="mt-2 text-xs font-semibold text-slate-500">
          {formatRoundLabel(game.roundWind ?? "east", game.roundNumber ?? 1, language)} /{" "}
          {game.honba}
          {t("honba", language)}
        </p>
        {onToggleRiichiSeat ? (
          <button
            className={`mt-2 w-full rounded border px-2 py-1 text-xs font-black transition disabled:cursor-not-allowed ${
              isRiichi
                ? "border-rose-300/70 bg-rose-300/15 text-rose-100"
                : "border-cyan-300/15 bg-[#0f141d] text-slate-300 hover:border-cyan-300/35 disabled:text-slate-600"
            }`}
            disabled={/*!canDeclareRiichi && !isRiichi*/false}
            onClick={() => onToggleRiichiSeat(seat)}
            type="button"
          >
            {t("riichiDeclaration", language)}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function getSeatAccentClasses(seat: SeatWind) {
  if (seat === "east") {
    return {
      bar: "bg-rose-300/65",
      border: "border-rose-200/20",
    };
  }

  if (seat === "south") {
    return {
      bar: "bg-cyan-300/65",
      border: "border-cyan-200/20",
    };
  }

  if (seat === "west") {
    return {
      bar: "bg-amber-300/65",
      border: "border-amber-200/20",
    };
  }

  return {
    bar: "bg-emerald-300/65",
    border: "border-emerald-200/20",
  };
}

function getJikaze(seat: SeatWind, dealer: SeatWind): SeatWind {
  const dealerIndex = seatWinds.indexOf(dealer);
  const seatIndex = seatWinds.indexOf(seat);
  return seatWinds[(seatIndex - dealerIndex + seatWinds.length) % seatWinds.length];
}

function getSeatCompassClass(seat: SeatWind, viewerSeat: SeatWind): string {
  const viewerIndex = seatWinds.indexOf(viewerSeat);
  const seatIndex = seatWinds.indexOf(seat);
  const relative = (seatIndex - viewerIndex + seatWinds.length) % seatWinds.length;

  if (relative === 0) {
    return "bottom-0 left-1/2 -translate-x-1/2";
  }

  if (relative === 1) {
    return "right-0 top-1/2 -translate-y-1/2";
  }

  if (relative === 2) {
    return "left-1/2 top-0 -translate-x-1/2";
  }

  return "left-0 top-1/2 -translate-y-1/2";
}

function formatHan(han: number, language: Language): string {
  return language === "ja" ? `${han}飜` : `${han}番`;
}

function formatFu(fu: number): string {
  return `${fu}符`;
}

function formatTenpaiNames(tenpaiSeats: SeatWind[], game: Game): string {
  if (!tenpaiSeats.length) {
    return "-";
  }

  return tenpaiSeats.map((seat) => game.seats[seat].name).join(" / ");
}

function formatDeltaSummary(deltas: Record<SeatWind, number>): string {
  const values = Object.values(deltas).filter((delta) => delta !== 0);

  if (!values.length) {
    return "0";
  }

  return values
    .map((delta) => (delta > 0 ? `+${delta}` : String(delta)))
    .join(" / ");
}
