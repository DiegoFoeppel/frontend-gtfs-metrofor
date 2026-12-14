import { describe, expect, it } from "vitest";
import {
  createStaticFeed,
  getRouteTrips,
  getRoutes,
  getStops,
  getStopsByRouteId,
  getStopTimetables,
  getTravelTime,
} from "./queries";
import type { StaticCityData } from "./types";

// Consultas sobre os JSON reais de public/data: invariantes que não dependem
// de horários específicos (a paridade exata com a API é a Fase 4).
// Ceará: o app ainda não carrega Recife (entra com a cidade em config/cities.ts)
const raw = import.meta.glob(["../../public/data/*.json", "!../../public/data/recife.json"], {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;

const feed = createStaticFeed(Object.values(raw).map((r) => JSON.parse(r) as StaticCityData));

describe("feed real", () => {
  it("junta as três cidades", () => {
    expect(getRoutes(feed)).toHaveLength(7);
    expect(getStops(feed)).toHaveLength(64);
  });

  it.each(getRoutes(feed).map((r) => [r.routeId, r.routeLongName, r.stopCount!] as const))(
    "rota %s (%s): paradas, tempos entre vizinhas e viagens de hoje",
    (routeId, _name, stopCount) => {
      for (const dir of [0, 1]) {
        const { stops, directions } = getStopsByRouteId(feed, routeId, dir);
        expect(stops).toHaveLength(stopCount);
        expect(directions.map((d) => d.id)).toEqual([0, 1]);

        // todo par de paradas vizinhas tem tempo direto, coerente (mín ≤ mediana ≤ máx)
        for (let i = 0; i < stops.length - 1; i++) {
          const tt = getTravelTime(feed, routeId, stops[i].stopId, stops[i + 1].stopId, dir);
          expect(tt.trips).toBeGreaterThan(0);
          expect(tt.minMinutes).toBeLessThanOrEqual(tt.minutes);
          expect(tt.minutes).toBeLessThanOrEqual(tt.maxMinutes);
        }
      }
      // 2026-12-09 (quarta) está dentro do calendar do feed
      const trips = getRouteTrips(feed, routeId, null, new Date("2026-12-09T15:00:00Z"));
      expect(trips.length).toBeGreaterThan(0);
    },
  );

  it("toda parada tem grade e, de manhã cedo, próximas partidas", () => {
    for (const stop of getStops(feed)) {
      const grade = getStopTimetables(feed, stop.stopId).timetables!;
      expect(grade.length).toBeGreaterThan(0);
      for (const g of grade) expect(g.horarios.length).toBeGreaterThan(0);
    }
    const early = new Date("2026-12-09T03:00:00Z"); // 00:00 em Fortaleza
    const next = getStopTimetables(feed, "14", 1, undefined, early).nextDepartures!;
    expect(next).toHaveLength(5);
    expect([...next].sort()).toEqual(next);
  });

  it("parada compartilhada de Sobral (56) serve as rotas 4 e 5", () => {
    const grade = getStopTimetables(feed, "56").timetables!;
    expect([...new Set(grade.map((g) => g.routeId))].sort()).toEqual(["4", "5"]);
    expect(getStopTimetables(feed, "56", undefined, "5").timetables!.every((g) => g.routeId === "5")).toBe(true);
  });
});
