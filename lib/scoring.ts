export type SeatWind = "east" | "south" | "west" | "north";

export type WinType = "ron" | "tsumo";

export type LimitName =
  | "mangan"
  | "haneman"
  | "baiman"
  | "sanbaiman"
  | "yakuman";

export type ScoreInput = {
  han: number;
  fu: number;
  winType: WinType;
  winnerSeat: SeatWind;
  honba?: number;
  riichiSticks?: number;
  yakumanCount?: number;
};

export type RonScore = {
  winType: "ron";
  loserPays: number;
  winnerReceives: number;
};

export type TsumoScore = {
  winType: "tsumo";
  dealerPays: number;
  nonDealerPays: number;
  winnerReceives: number;
};

export type ScoreResult = {
  input: Required<ScoreInput>;
  isDealer: boolean;
  basePoints: number;
  limitName: LimitName | null;
  payments: RonScore | TsumoScore;
};

export type RuleSet = {
  kiriageMangan: boolean;
  bao: boolean;
  kazoeYakuman: boolean;
  multipleYakuman: boolean;
};

export type UmaSettings = {
  first: number;
  second: number;
  third: number;
  fourth: number;
};

export type UmaTieMode = "seatOrder" | "split";

export type FinalScoreInput = {
  playerId: string;
  playerName: string;
  rawScore: number;
};

export type FinalScoreResult = FinalScoreInput & {
  placement: number;
  scorePoints: number;
  uma: number;
  oka: number;
  tournamentPoints: number;
};

export type RonHandInput = {
  scores: Record<SeatWind, number>;
  han: number;
  fu: number;
  yakumanCount?: number;
  winnerSeat: SeatWind;
  loserSeat: SeatWind;
  honba: number;
  riichiSticks?: number;
  rules: RuleSet;
};

export type RonHandResult = {
  score: ScoreResult;
  deltas: Record<SeatWind, number>;
  nextScores: Record<SeatWind, number>;
};

export type TsumoHandInput = Omit<RonHandInput, "loserSeat">;

export type TsumoHandResult = {
  score: ScoreResult;
  deltas: Record<SeatWind, number>;
  nextScores: Record<SeatWind, number>;
};

export type ExhaustiveDrawResult = {
  deltas: Record<SeatWind, number>;
  nextScores: Record<SeatWind, number>;
};

export const seatWinds: SeatWind[] = ["east", "south", "west", "north"];

export const defaultRules: RuleSet = {
  kiriageMangan: true,
  bao: false,
  kazoeYakuman: true,
  multipleYakuman: true,
};

export const defaultUma: UmaSettings = {
  first: 15,
  second: 5,
  third: -5,
  fourth: -15,
};

export const defaultFinalScoreRules = {
  startingScore: 25000,
  returnScore: 30000,
  useOka: true,
  umaTieMode: "seatOrder" as UmaTieMode,
};

const HONBA_PAYMENT_RON = 300;
const HONBA_PAYMENT_TSUMO = 100;
const RIICHI_STICK_VALUE = 1000;

export function calculateScore(input: ScoreInput, rules: RuleSet): ScoreResult {
  const normalizedInput = normalizeScoreInput(input);
  const isDealer = normalizedInput.winnerSeat === "east";
  const rawBasePoints = calculateRawBasePoints(normalizedInput);
  const limitName = getLimitName(normalizedInput, rawBasePoints, rules);
  const basePoints = limitName
    ? getLimitBasePointsForName(limitName, normalizedInput.yakumanCount)
    : rawBasePoints;

  const payments =
    normalizedInput.winType === "ron"
      ? calculateRonPayment(normalizedInput, basePoints, isDealer)
      : calculateTsumoPayment(normalizedInput, basePoints, isDealer);

  return {
    input: normalizedInput,
    isDealer,
    basePoints,
    limitName,
    payments,
  };
}

export function normalizeScoreInput(input: ScoreInput): Required<ScoreInput> {
  return {
    ...input,
    honba: input.honba ?? 0,
    riichiSticks: input.riichiSticks ?? 0,
    yakumanCount: input.yakumanCount ?? 0,
  };
}

export function calculateBasePoints(input: Required<ScoreInput>): number {
  if (input.yakumanCount > 0) {
    return 8000 * input.yakumanCount;
  }

  return Math.min(calculateRawBasePoints(input), getLimitBasePoints(input.han));
}

export function calculateRawBasePoints(input: Required<ScoreInput>): number {
  if (input.yakumanCount > 0) {
    return 8000 * input.yakumanCount;
  }

  return input.fu * 2 ** (input.han + 2);
}

export function getLimitName(
  input: Required<ScoreInput>,
  basePoints: number,
  rules: RuleSet
): LimitName | null {
  if (input.yakumanCount > 0) {
    return "yakuman";
  }

  if (input.han >= 13) {
    return rules.kazoeYakuman ? "yakuman" : "sanbaiman";
  }

  if (input.han >= 11) {
    return "sanbaiman";
  }

  if (input.han >= 8) {
    return "baiman";
  }

  if (input.han >= 6) {
    return "haneman";
  }

  if (input.han >= 5 || basePoints >= 2000) {
    return "mangan";
  }

  if (
    rules.kiriageMangan &&
    ((input.han === 4 && input.fu >= 30) ||
      (input.han === 3 && input.fu >= 60))
  ) {
    return "mangan";
  }

  return null;
}

export function calculateRonHand(input: RonHandInput): RonHandResult {
  if (input.winnerSeat === input.loserSeat) {
    throw new Error("Winner and discarder must be different seats.");
  }

  const score = calculateScore(
    {
      han: input.han,
      fu: input.fu,
      winType: "ron",
      winnerSeat: input.winnerSeat,
      honba: input.honba,
      riichiSticks: input.riichiSticks ?? 0,
      yakumanCount: input.yakumanCount ?? 0,
    },
    input.rules
  );

  if (score.payments.winType !== "ron") {
    throw new Error("Expected a ron score.");
  }

  const payment = score.payments.loserPays;
  const riichiPayment = (input.riichiSticks ?? 0) * RIICHI_STICK_VALUE;
  const deltas = zeroSeatRecord();
  deltas[input.winnerSeat] = payment + riichiPayment;
  deltas[input.loserSeat] = -payment;

  const nextScores = { ...input.scores };
  nextScores[input.winnerSeat] += payment + riichiPayment;
  nextScores[input.loserSeat] -= payment;

  return {
    score,
    deltas,
    nextScores,
  };
}

export function calculateTsumoHand(input: TsumoHandInput): TsumoHandResult {
  const score = calculateScore(
    {
      han: input.han,
      fu: input.fu,
      winType: "tsumo",
      winnerSeat: input.winnerSeat,
      honba: input.honba,
      riichiSticks: input.riichiSticks ?? 0,
      yakumanCount: input.yakumanCount ?? 0,
    },
    input.rules
  );

  if (score.payments.winType !== "tsumo") {
    throw new Error("Expected a tsumo score.");
  }

  const deltas = zeroSeatRecord();
  deltas[input.winnerSeat] = score.payments.winnerReceives;

  for (const seat of seatWinds) {
    if (seat === input.winnerSeat) {
      continue;
    }

    const payment =
      seat === "east" ? score.payments.dealerPays : score.payments.nonDealerPays;
    deltas[seat] = -payment;
  }

  const nextScores = { ...input.scores };
  for (const seat of seatWinds) {
    nextScores[seat] += deltas[seat];
  }

  return {
    score,
    deltas,
    nextScores,
  };
}

export function calculateExhaustiveDraw({
  scores,
  tenpaiSeats,
}: {
  scores: Record<SeatWind, number>;
  tenpaiSeats: SeatWind[];
}): ExhaustiveDrawResult {
  const uniqueTenpaiSeats = Array.from(new Set(tenpaiSeats));
  const tenpaiCount = uniqueTenpaiSeats.length;
  const deltas = zeroSeatRecord();

  if (tenpaiCount > 0 && tenpaiCount < 4) {
    const tenpaiGain = 3000 / tenpaiCount;
    const notenPayment = 3000 / (4 - tenpaiCount);

    for (const seat of seatWinds) {
      if (uniqueTenpaiSeats.includes(seat)) {
        deltas[seat] = tenpaiGain;
      } else {
        deltas[seat] = -notenPayment;
      }
    }
  }

  const nextScores = { ...scores };
  for (const seat of seatWinds) {
    nextScores[seat] += deltas[seat];
  }

  return { deltas, nextScores };
}

export function calculateFinalResults({
  finalScores,
  uma,
  startingScore = defaultFinalScoreRules.startingScore,
  returnScore = defaultFinalScoreRules.returnScore,
  useOka = defaultFinalScoreRules.useOka,
  umaTieMode = defaultFinalScoreRules.umaTieMode,
}: {
  finalScores: FinalScoreInput[];
  uma: UmaSettings;
  startingScore?: number;
  returnScore?: number;
  useOka?: boolean;
  umaTieMode?: UmaTieMode;
}): FinalScoreResult[] {
  const effectiveReturnScore = useOka ? returnScore : startingScore;
  const oka = useOka
    ? ((effectiveReturnScore - startingScore) * finalScores.length) / 1000
    : 0;
  const sorted = [...finalScores].sort((a, b) => b.rawScore - a.rawScore);

  if (umaTieMode === "seatOrder") {
    return sorted.map((result, index) => {
      const placement = index + 1;
      const scorePoints = (result.rawScore - effectiveReturnScore) / 1000;
      const placementUma = getUmaForPlacement(placement, uma);
      const placementOka = placement === 1 ? oka : 0;

      return {
        ...result,
        placement,
        scorePoints,
        uma: placementUma,
        oka: placementOka,
        tournamentPoints: scorePoints + placementUma + placementOka,
      };
    });
  }

  return sorted.map((result, index) => {
    const placement = index + 1;
    const scorePoints = (result.rawScore - effectiveReturnScore) / 1000;
    const tiedPlayers = sorted.filter(
      (player) => player.rawScore === result.rawScore
    );
    const firstTieIndex = sorted.findIndex(
      (player) => player.rawScore === result.rawScore
    );
    const placementUma =
      tiedPlayers.reduce(
        (total, _player, tieIndex) =>
          total + getUmaForPlacement(firstTieIndex + tieIndex + 1, uma),
        0
      ) / tiedPlayers.length;
    const topTieCount = sorted.filter(
      (player) => player.rawScore === sorted[0]?.rawScore
    ).length;
    const placementOka =
      result.rawScore === sorted[0]?.rawScore ? oka / topTieCount : 0;

    return {
      ...result,
      placement,
      scorePoints,
      uma: placementUma,
      oka: placementOka,
      tournamentPoints: scorePoints + placementUma + placementOka,
    };
  });
}

export function rotateDealer(currentDealer: SeatWind): SeatWind {
  const currentIndex = seatWinds.indexOf(currentDealer);
  return seatWinds[(currentIndex + 1) % seatWinds.length];
}

export function roundUpToHundred(points: number): number {
  return Math.ceil(points / 100) * 100;
}

function calculateRonPayment(
  input: Required<ScoreInput>,
  basePoints: number,
  isDealer: boolean
): RonScore {
  const multiplier = isDealer ? 6 : 4;
  const handPayment = roundUpToHundred(basePoints * multiplier);
  const honbaPayment = input.honba * HONBA_PAYMENT_RON;
  const riichiPayment = input.riichiSticks * RIICHI_STICK_VALUE;
  const loserPays = handPayment + honbaPayment;

  return {
    winType: "ron",
    loserPays,
    winnerReceives: loserPays + riichiPayment,
  };
}

function calculateTsumoPayment(
  input: Required<ScoreInput>,
  basePoints: number,
  isDealer: boolean
): TsumoScore {
  const honbaPaymentPerPlayer = input.honba * HONBA_PAYMENT_TSUMO;
  const riichiPayment = input.riichiSticks * RIICHI_STICK_VALUE;

  if (isDealer) {
    const dealerPays = 0;
    const nonDealerPays =
      roundUpToHundred(basePoints * 2) + honbaPaymentPerPlayer;

    return {
      winType: "tsumo",
      dealerPays,
      nonDealerPays,
      winnerReceives: nonDealerPays * 3 + riichiPayment,
    };
  }

  const dealerPays = roundUpToHundred(basePoints * 2) + honbaPaymentPerPlayer;
  const nonDealerPays = roundUpToHundred(basePoints) + honbaPaymentPerPlayer;

  return {
    winType: "tsumo",
    dealerPays,
    nonDealerPays,
    winnerReceives: dealerPays + nonDealerPays * 2 + riichiPayment,
  };
}

function getLimitBasePoints(han: number): number {
  if (han >= 13) {
    return 8000;
  }

  if (han >= 11) {
    return 6000;
  }

  if (han >= 8) {
    return 4000;
  }

  if (han >= 6) {
    return 3000;
  }

  if (han >= 5) {
    return 2000;
  }

  return 2000;
}

function getLimitBasePointsForName(
  limitName: LimitName,
  yakumanCount: number
): number {
  if (limitName === "yakuman") {
    return 8000 * Math.max(1, yakumanCount);
  }

  if (limitName === "sanbaiman") {
    return 6000;
  }

  if (limitName === "baiman") {
    return 4000;
  }

  if (limitName === "haneman") {
    return 3000;
  }

  return 2000;
}

function getUmaForPlacement(placement: number, uma: UmaSettings): number {
  if (placement === 1) {
    return uma.first;
  }

  if (placement === 2) {
    return uma.second;
  }

  if (placement === 3) {
    return uma.third;
  }

  return uma.fourth;
}

function zeroSeatRecord(): Record<SeatWind, number> {
  return {
    east: 0,
    south: 0,
    west: 0,
    north: 0,
  };
}
