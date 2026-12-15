import { describe, expect, it } from "vitest";
import { mergeStops } from "./stations";

const stop = (stopId: string, stopName: string, stopLat: number) => ({
  stopId,
  stopName,
  stopCode: "",
  stopLat,
  stopLon: -38.56,
});

describe("mergeStops", () => {
  it("junta as paradas de uma baldeação numa estação só", () => {
    const merged = mergeStops([stop("5", "Parangaba", -3.7759), stop("31", "Parangaba - NE", -3.7762)]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ stopId: "5", stopName: "Parangaba", stopIds: ["5", "31"] });
  });

  it("não junta nomes iguais em lugares distantes, nem vizinhas de nomes diferentes", () => {
    const stops = [
      stop("14", "Padre Cícero", -3.74),
      stop("44", "Padre Cícero", -7.21),
      stop("1", "Chico da Silva", -3.7801),
      stop("2", "Moura Brasil", -3.7805),
    ];

    expect(mergeStops(stops)).toEqual(stops);
  });
});
