import type {
  FinalScoreResult,
  SeatWind,
  UmaSettings,
  UmaTieMode,
} from "./scoring";

export type RoundWind = "east" | "south";

export type Player = {
  id: string;
  name: string;
};

export type HandLog = {
  id: string;
  outcome: "ron" | "tsumo" | "ryuukyoku";
  handNumber: number;
  roundWind: RoundWind;
  roundNumber: number;
  honba: number;
  riichiSticks: number;
  winnerSeat?: SeatWind;
  loserSeat?: SeatWind;
  tenpaiSeats?: SeatWind[];
  han: number;
  fu: number;
  yakumanCount: number;
  payment: number;
  deltas: Record<SeatWind, number>;
  previousScores: Record<SeatWind, number>;
  previousDealer: SeatWind;
  previousRoundWind: RoundWind;
  previousRoundNumber: number;
  previousHonba: number;
  previousRiichiSticks: number;
};

export type Game = {
  id: string;
  name: string;
  status: "active" | "finished";
  seats: Record<SeatWind, Player>;
  scores: Record<SeatWind, number>;
  dealer: SeatWind;
  roundWind: RoundWind;
  roundNumber: number;
  honba: number;
  riichiSticks: number;
  hands: HandLog[];
  finalResults?: FinalScoreResult[];
};

export type Tournament = {
  id: string;
  name: string;
  players: Player[];
  uma: UmaSettings;
  rules?: TournamentRules;
  games: Game[];
  createdAt: string;
};

export type TournamentRules = {
  kiriageMangan: boolean;
  useOka: boolean;
  startingScore: number;
  returnScore: number;
  umaTieMode: UmaTieMode;
};

export type Standing = Player & {
  points: number;
  games: number;
};

export type PlayerStats = Player & {
  hanchans: number;
  ronHands: number;
  wins: number;
  tsumoWins: number;
  dealIns: number;
  dealInRate: number;
  tsumoRate: number;
  averageWinPoint: number;
};

export const startingScores: Record<SeatWind, number> = {
  east: 25000,
  south: 25000,
  west: 25000,
  north: 25000,
};

export const defaultTournamentRules: TournamentRules = {
  kiriageMangan: true,
  useOka: true,
  startingScore: 25000,
  returnScore: 30000,
  umaTieMode: "seatOrder",
};

export function normalizeTournamentRules(
  rules: TournamentRules
): TournamentRules {
  return {
    ...rules,
    returnScore: rules.useOka ? rules.returnScore : rules.startingScore,
  };
}

export function getTournamentRules(tournament: Tournament): TournamentRules {
  return normalizeTournamentRules({
    ...defaultTournamentRules,
    ...tournament.rules,
  });
}

export const seatLabels: Record<SeatWind, { zh: string; ja: string }> = {
  east: { zh: "东", ja: "東" },
  south: { zh: "南", ja: "南" },
  west: { zh: "西", ja: "西" },
  north: { zh: "北", ja: "北" },
};

export function getStandings(tournament: Tournament): Standing[] {
  return tournament.players
    .map((player) => {
      const points = tournament.games.reduce((total, game) => {
        const result = game.finalResults?.find(
          (finalResult) => finalResult.playerId === player.id
        );
        return total + (result?.tournamentPoints ?? 0);
      }, 0);

      return {
        ...player,
        points,
        games: tournament.games.filter((game) =>
          game.finalResults?.some((result) => result.playerId === player.id)
        ).length,
      };
    })
    .sort((a, b) => b.points - a.points);
}

export function getPlayerStats(tournament: Tournament): PlayerStats[] {
  return tournament.players.map((player) => {
    let hanchans = 0;
    let ronHands = 0;
    let wins = 0;
    let tsumoWins = 0;
    let dealIns = 0;
    let totalWinPoints = 0;

    for (const game of tournament.games) {
      const seats = Object.values(game.seats);
      const playedGame = seats.some((seatPlayer) => seatPlayer.id === player.id);

      if (!playedGame) {
        continue;
      }

      hanchans += 1;

      for (const hand of game.hands) {
        if (hand.outcome === "ryuukyoku") {
          continue;
        }

        const wonHand =
          hand.winnerSeat && game.seats[hand.winnerSeat]?.id === player.id;

        if (wonHand) {
          wins += 1;
          totalWinPoints += hand.payment;

          if (hand.outcome === "tsumo" || !hand.loserSeat) {
            tsumoWins += 1;
          }
        }

        if (hand.outcome === "ron") {
          ronHands += 1;
        }

        if (
          hand.loserSeat &&
          game.seats[hand.loserSeat]?.id === player.id
        ) {
          dealIns += 1;
        }
      }
    }

    return {
      ...player,
      hanchans,
      ronHands,
      wins,
      tsumoWins,
      dealIns,
      dealInRate: ronHands > 0 ? dealIns / ronHands : 0,
      tsumoRate: wins > 0 ? tsumoWins / wins : 0,
      averageWinPoint: wins > 0 ? totalWinPoints / wins : 0,
    };
  });
}

export function formatPoints(points: number): string {
  const rounded = Math.round(points * 10) / 10;
  return rounded > 0 ? `+${rounded.toFixed(1)}` : rounded.toFixed(1);
}

export function getNextRound(
  roundWind: RoundWind,
  roundNumber: number
): { roundWind: RoundWind; roundNumber: number } {
  if (roundNumber < 4) {
    return { roundWind, roundNumber: roundNumber + 1 };
  }

  if (roundWind === "east") {
    return { roundWind: "south", roundNumber: 1 };
  }

  return { roundWind: "south", roundNumber: 4 };
}

export function formatRoundLabel(
  roundWind: RoundWind,
  roundNumber: number,
  language: "zh" | "ja"
): string {
  const wind = seatLabels[roundWind][language];
  return language === "ja" ? `${wind}${roundNumber}局` : `${wind}${roundNumber}局`;
}
