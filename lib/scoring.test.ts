import { describe, expect, it } from "vitest";
import {
  calculateExhaustiveDraw,
  calculateFinalResults,
  calculateRonHand,
  calculateScore,
  calculateTsumoHand,
  defaultRules,
  defaultUma,
} from "./scoring";

describe("riichi scoring", () => {
  it("scores dealer ron with honba", () => {
    const result = calculateScore(
      {
        han: 3,
        fu: 40,
        honba: 1,
        winType: "ron",
        winnerSeat: "east",
      },
      defaultRules
    );

    expect(result.payments).toEqual({
      winType: "ron",
      loserPays: 8000,
      winnerReceives: 8000,
    });
  });

  it("applies ron deltas to the winner and discarder", () => {
    const result = calculateRonHand({
      scores: {
        east: 25000,
        south: 25000,
        west: 25000,
        north: 25000,
      },
      han: 2,
      fu: 30,
      winnerSeat: "south",
      loserSeat: "west",
      honba: 0,
      rules: defaultRules,
    });

    expect(result.nextScores.south).toBe(27000);
    expect(result.nextScores.west).toBe(23000);
    expect(result.nextScores.east).toBe(25000);
    expect(result.nextScores.north).toBe(25000);
  });

  it("scores yakuman ron through yakuman count", () => {
    const result = calculateRonHand({
      scores: {
        east: 25000,
        south: 25000,
        west: 25000,
        north: 25000,
      },
      han: 13,
      fu: 30,
      yakumanCount: 1,
      winnerSeat: "west",
      loserSeat: "north",
      honba: 0,
      rules: defaultRules,
    });

    expect(result.score.limitName).toBe("yakuman");
    expect(result.nextScores.west).toBe(57000);
    expect(result.nextScores.north).toBe(-7000);
  });

  it("awards carried riichi sticks to the ron winner", () => {
    const result = calculateRonHand({
      scores: {
        east: 25000,
        south: 25000,
        west: 25000,
        north: 25000,
      },
      han: 1,
      fu: 30,
      winnerSeat: "south",
      loserSeat: "west",
      honba: 2,
      riichiSticks: 1,
      rules: defaultRules,
    });

    expect(result.deltas.south).toBe(2600);
    expect(result.deltas.west).toBe(-1600);
    expect(result.nextScores.south).toBe(27600);
    expect(result.nextScores.west).toBe(23400);
  });

  it("applies tsumo deltas to all three paying players", () => {
    const result = calculateTsumoHand({
      scores: {
        east: 25000,
        south: 25000,
        west: 25000,
        north: 25000,
      },
      han: 2,
      fu: 30,
      winnerSeat: "south",
      honba: 0,
      rules: defaultRules,
    });

    expect(result.deltas.south).toBe(2000);
    expect(result.deltas.east).toBe(-1000);
    expect(result.deltas.west).toBe(-500);
    expect(result.deltas.north).toBe(-500);
  });

  it("applies noten payments on exhaustive draw", () => {
    const result = calculateExhaustiveDraw({
      scores: {
        east: 25000,
        south: 25000,
        west: 25000,
        north: 25000,
      },
      tenpaiSeats: ["east", "south"],
    });

    expect(result.deltas.east).toBe(1500);
    expect(result.deltas.south).toBe(1500);
    expect(result.deltas.west).toBe(-1500);
    expect(result.deltas.north).toBe(-1500);
  });

  it("calculates placement points with custom uma and oka", () => {
    const results = calculateFinalResults({
      finalScores: [
        { playerId: "a", playerName: "A", rawScore: 42000 },
        { playerId: "b", playerName: "B", rawScore: 28000 },
        { playerId: "c", playerName: "C", rawScore: 18000 },
        { playerId: "d", playerName: "D", rawScore: 12000 },
      ],
      uma: defaultUma,
    });

    expect(results.map((result) => result.playerName)).toEqual([
      "A",
      "B",
      "C",
      "D",
    ]);
    expect(results[0].tournamentPoints).toBe(47);
    expect(results[1].tournamentPoints).toBe(3);
    expect(results[2].tournamentPoints).toBe(-17);
    expect(results[3].tournamentPoints).toBe(-33);
  });

  it("uses starting score as return score when oka is disabled", () => {
    const results = calculateFinalResults({
      finalScores: [
        { playerId: "a", playerName: "A", rawScore: 42000 },
        { playerId: "b", playerName: "B", rawScore: 28000 },
        { playerId: "c", playerName: "C", rawScore: 18000 },
        { playerId: "d", playerName: "D", rawScore: 12000 },
      ],
      uma: defaultUma,
      useOka: false,
    });

    expect(results[0].oka).toBe(0);
    expect(results[0].scorePoints).toBe(17);
    expect(results[0].tournamentPoints).toBe(32);
  });

  it("splits uma between tied placements", () => {
    const results = calculateFinalResults({
      finalScores: [
        { playerId: "a", playerName: "A", rawScore: 30000 },
        { playerId: "b", playerName: "B", rawScore: 30000 },
        { playerId: "c", playerName: "C", rawScore: 22000 },
        { playerId: "d", playerName: "D", rawScore: 18000 },
      ],
      uma: defaultUma,
      umaTieMode: "split",
      useOka: false,
    });

    expect(results[0].uma).toBe(10);
    expect(results[1].uma).toBe(10);
    expect(results[2].uma).toBe(-5);
    expect(results[3].uma).toBe(-15);
  });
});
