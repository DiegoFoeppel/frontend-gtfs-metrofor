import { describe, expect, it } from "vitest";
import { miniCity } from "./__fixtures__/miniCity";
import type { StaticCityData } from "./types";
import { validateStaticCityData } from "./validate";

const clone = (): StaticCityData => structuredClone(miniCity);

describe("validateStaticCityData", () => {
  it("aceita a fixture real", () => {
    expect(validateStaticCityData(miniCity)).toEqual([]);
  });

  it("aceita horários depois de 24:00:00", () => {
    const d = clone();
    d.trips[0].stopTimes = [
      ["66", "23:50:00", "23:50:00"],
      ["65", "24:05:00", "24:05:00"],
    ];
    expect(validateStaticCityData(d)).toEqual([]);
  });

  it("rejeita parada inexistente", () => {
    const d = clone();
    d.trips[0].stopTimes[0][0] = "999";
    expect(validateStaticCityData(d).join()).toContain("parada 999 inexistente");
  });

  it("rejeita rota e service inexistentes", () => {
    const d = clone();
    d.trips[0].routeId = "99";
    d.trips[1].serviceId = "9";
    const errors = validateStaticCityData(d).join();
    expect(errors).toContain("rota 99 inexistente");
    expect(errors).toContain("service 9 inexistente");
  });

  it("rejeita horário inválido e fora de ordem", () => {
    const d = clone();
    d.trips[0].stopTimes[0][1] = "7:00";
    d.trips[1].stopTimes = [
      ["65", "07:30:00", "07:30:00"],
      ["66", "07:20:00", "07:20:00"],
    ];
    const errors = validateStaticCityData(d).join();
    expect(errors).toContain("horário inválido");
    expect(errors).toContain("fora de ordem");
  });

  it("rejeita headsign com espaço, id duplicado e cityId divergente", () => {
    const d = clone();
    d.trips[0].headsign = " Aeroporto";
    d.trips[1].tripId = "7001";
    d.routes[0].cityId = "2";
    const errors = validateStaticCityData(d).join();
    expect(errors).toContain("espaços nas pontas");
    expect(errors).toContain("tripId duplicado");
    expect(errors).toContain("cityId 2 != 1");
  });

  it("rejeita parada sem viagem e schemaVersion diferente", () => {
    const d = clone();
    d.stops.push({ stopId: "1", stopCode: "X", stopName: "X", stopLat: 0, stopLon: 0 });
    (d as { schemaVersion: number }).schemaVersion = 2;
    const errors = validateStaticCityData(d).join();
    expect(errors).toContain("parada 1 sem nenhuma viagem");
    expect(errors).toContain("schemaVersion 2");
  });
});
