import { describe, expect, it } from "vitest";
import { estimateTrains, pickHorarios } from "./trains";
import { toMinutes } from "./time";

const line = [
  ["06:00", "06:10"],
  ["06:04", "06:14"],
  ["06:12", "06:22"],
];

describe("estimateTrains", () => {
  it("localiza o trem entre duas paradas", () => {
    expect(estimateTrains(line, toMinutes("06:06"))).toEqual([
      { departure: "06:00", stopIndex: 1, sinceMinutes: 2, nextInMinutes: 6 },
    ]);
  });

  it("retorna todos os trens em viagem", () => {
    expect(
      estimateTrains(line, toMinutes("06:11")).map((t) => t.stopIndex),
    ).toEqual([1, 0]);
  });

  it("não retorna trem antes da primeira partida nem depois da chegada", () => {
    expect(estimateTrains(line, toMinutes("05:59"))).toEqual([]);
    expect(estimateTrains(line, toMinutes("06:23"))).toEqual([]);
  });

  it("ignora viagem que não chega ao fim da linha", () => {
    expect(estimateTrains([["06:00"], []], toMinutes("06:00"))).toEqual([]);
  });
});

describe("pickHorarios", () => {
  it("usa o nome do sentido em parada compartilhada por duas linhas", () => {
    const groups = [
      { routeId: "4", directionId: 0, sentido: "Cohab III", horarios: ["06:00"] },
      { routeId: "4", directionId: 0, sentido: "Cohab II", horarios: ["07:00"] },
    ];
    expect(pickHorarios(groups, 0, " Cohab II")).toEqual(["07:00"]);
  });
});
