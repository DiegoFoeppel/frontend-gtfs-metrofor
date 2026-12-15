import { describe, expect, it } from "vitest";
import {
  createStaticFeed,
  getRouteTrips,
  getRoutes,
  getStops,
  getStopsByRouteId,
  getStopTimetables,
  getTravelTime,
  serviceRunsOn,
  StaticQueryError,
  toSeconds,
} from "./queries";
import { miniCity } from "./__fixtures__/miniCity";
import type { StaticCityData, StaticStopTime, StaticTrip } from "./types";
import { validateStaticCityData } from "./validate";

// 2026-12-09 é quarta; 15:00Z = 12:00 em Fortaleza (UTC-3, sem horário de verão)
const WED_NOON = new Date("2026-12-09T15:00:00Z");
const SUN_NOON = new Date("2026-12-13T15:00:00Z");

const trip = (
  tripId: string,
  directionId: number,
  stopTimes: StaticStopTime[],
  serviceId = "all",
  routeId = "9",
  headsign = directionId === 0 ? "Fim" : "Começo",
): StaticTrip => ({ tripId, routeId, directionId, headsign, serviceId, stopTimes });

const t = (stopId: string, time: string): StaticStopTime => [stopId, time, time];

/** Rota 9 (3 paradas A-B-C) + rota 8 que também para em B (parada compartilhada). */
const synthetic: StaticCityData = {
  schemaVersion: 1,
  city: "sobral",
  cityId: "2",
  feed: { version: "1", startDate: "2026-01-01", endDate: "2027-12-31" },
  services: [
    { serviceId: "all", days: [true, true, true, true, true, true, true], startDate: "2026-01-01", endDate: "2027-12-31" },
    { serviceId: "wk", days: [true, true, true, true, true, false, false], startDate: "2026-01-01", endDate: "2027-12-31" },
    { serviceId: "old", days: [true, true, true, true, true, true, true], startDate: "2025-01-01", endDate: "2025-12-31" },
  ],
  routes: [9, 8].map((n) => ({
    routeId: String(n),
    agencyId: "1",
    cityId: "2",
    routeShortName: null,
    routeLongName: ` Linha ${n} `,
    routeDesc: "d",
    routeType: 0,
    routeUrl: "",
    routeColor: "aabbcc",
    routeTextColor: "FFFFFF",
    stopCount: n === 9 ? 3 : 2,
  })),
  stops: ["A", "B", "C", "D"].map((id, i) => ({
    stopId: id,
    stopCode: id,
    stopName: `Parada ${id}`,
    stopLat: -3 - i / 100,
    stopLon: -40,
  })),
  trips: [
    // sentido 0 (A→B→C): 10, 12 e 14 min de A até C; a de 5 paradas curtas não é a mais completa
    trip("0a", 0, [t("A", "06:00:00"), t("B", "06:05:00"), t("C", "06:10:00")]),
    trip("0b", 0, [t("A", "08:00:00"), t("B", "08:06:00"), t("C", "08:12:00")]),
    trip("0c", 0, [t("A", "12:00:00"), t("B", "12:07:00"), t("C", "12:14:00")]),
    trip("0short", 0, [t("A", "05:00:00"), t("B", "05:05:00")]),
    // sentido 1 (C→B→A), só em dia útil, e uma que passa da meia-noite
    trip("1a", 1, [t("C", "07:00:00"), t("B", "07:05:00"), t("A", "07:10:00")], "wk"),
    trip("1late", 1, [t("C", "23:50:00"), t("B", "24:05:00"), t("A", "24:15:00")]),
    // serviço vencido (2025) nunca aparece em "hoje"
    trip("0old", 0, [t("A", "09:00:00"), t("B", "09:05:00"), t("C", "09:10:00")], "old"),
    // rota 8 passa por B e D
    trip("8x", 0, [t("B", "12:30:00"), t("D", "12:40:00")], "all", "8", "Dê"),
  ],
};
const feed = createStaticFeed([synthetic]);
const real = createStaticFeed([miniCity]);

describe("dia de serviço", () => {
  // uma viagem só de dias úteis e outra só de sábado, no mesmo trecho
  const service = (serviceId: string, days: boolean[]) => ({
    serviceId,
    days: days as StaticCityData["services"][number]["days"],
    startDate: "2026-01-01",
    endDate: "2027-12-31",
  });
  const trip = (tripId: string, serviceId: string, dep: string, arr: string) => ({
    tripId,
    routeId: miniCity.routes[0].routeId,
    directionId: 0,
    headsign: "X",
    serviceId,
    stopTimes: [
      [miniCity.stops[0].stopId, dep, dep] as [string, string, string],
      [miniCity.stops[1].stopId, arr, arr] as [string, string, string],
    ],
  });
  const feed = createStaticFeed([
    {
      ...miniCity,
      services: [
        service("util", [true, true, true, true, true, false, false]),
        service("sab", [false, false, false, false, false, true, false]),
      ],
      trips: [trip("u", "util", "13:00:00", "13:10:00"), trip("s", "sab", "14:00:00", "14:20:00")],
    },
  ]);
  const [a, b] = miniCity.stops.map((s) => s.stopId);
  const routeId = miniCity.routes[0].routeId;
  const WED = "2026-12-09";
  const SAT = "2026-12-12";
  const SUN = "2026-12-13";
  const times = (date: string) =>
    getStopTimetables(feed, a, undefined, undefined, new Date(), 5, date).timetables?.flatMap((t) => t.horarios);

  it("grade: só as viagens do dia pedido", () => {
    expect(times(WED)).toEqual(["13:00"]);
    expect(times(SAT)).toEqual(["14:00"]);
    expect(times(SUN)).toEqual([]);
  });

  it("sem data, usa o dia de `now`: próximas partidas de sábado", () => {
    const now = new Date(`${SAT}T15:00:00Z`); // 12:00 em Fortaleza
    expect(getStopTimetables(feed, a, 0, undefined, now).nextDepartures).toEqual(["14:00"]);
  });

  it("tempo de viagem: só as viagens do dia; dia sem viagem é 404", () => {
    expect(getTravelTime(feed, routeId, a, b, 0, WED).minutes).toBe(10);
    expect(getTravelTime(feed, routeId, a, b, 0, SAT).minutes).toBe(20);
    expect(() => getTravelTime(feed, routeId, a, b, 0, SUN)).toThrow(/direct trip/);
  });

  it("data inválida é 400", () => {
    expect(() => getTravelTime(feed, routeId, a, b, 0, "2026-02-30")).toThrow(/YYYY-MM-DD/);
  });
});

const fails = (fn: () => unknown, status: number) => {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(StaticQueryError);
    expect((e as StaticQueryError).status).toBe(status);
    return;
  }
  throw new Error("esperava um erro");
};

describe("fixtures", () => {
  it("a fixture sintética é um JSON válido do contrato", () => {
    expect(validateStaticCityData(synthetic)).toEqual([]);
  });
});

describe("toSeconds / serviceRunsOn", () => {
  it("converte e aceita 24h+", () => {
    expect(toSeconds("24:10:30")).toBe(87030);
  });
  it("respeita intervalo e dia da semana", () => {
    const wk = feed.servicesById.get("wk");
    expect(serviceRunsOn(wk, "2026-12-09")).toBe(true); // quarta
    expect(serviceRunsOn(wk, "2026-12-13")).toBe(false); // domingo
    expect(serviceRunsOn(feed.servicesById.get("old"), "2026-12-09")).toBe(false);
    expect(serviceRunsOn(undefined, "2026-12-09")).toBe(false);
  });
});

describe("getRoutes / getStops", () => {
  it("devolve as rotas com stopCount e as paradas", () => {
    expect(getRoutes(feed).map((r) => r.routeId)).toEqual(["9", "8"]);
    expect(getRoutes(real)[0].stopCount).toBe(2);
    expect(getStops(feed)).toHaveLength(4);
  });
  it("devolve cópias (não expõe o estado interno)", () => {
    getRoutes(feed)[0].routeColor = "000000";
    expect(getRoutes(feed)[0].routeColor).toBe("aabbcc");
  });
});

describe("getStopsByRouteId", () => {
  it("usa a viagem mais completa e a ordem de stop_sequence", () => {
    const r = getStopsByRouteId(feed, "9", 0);
    expect(r.stops.map((s) => s.stopId)).toEqual(["A", "B", "C"]);
    expect(Object.keys(r.stops[0]).sort()).toEqual(["stopCode", "stopId", "stopLat", "stopLon", "stopName"]);
  });
  it("sentido 1 vem invertido; sentido padrão é 0", () => {
    expect(getStopsByRouteId(feed, "9", 1).stops.map((s) => s.stopId)).toEqual(["C", "B", "A"]);
    expect(getStopsByRouteId(feed, "9").stops.map((s) => s.stopId)).toEqual(["A", "B", "C"]);
  });
  it("lista os sentidos com id e headsign, e faz trim do nome da rota", () => {
    const r = getStopsByRouteId(feed, "9", 0);
    expect(r.directions).toEqual([
      { id: 0, label: "Fim" },
      { id: 1, label: "Começo" },
    ]);
    expect(r.route.routeLongName).toBe("Linha 9");
    expect(Object.keys(r.route).sort()).toEqual(
      ["routeColor", "routeDesc", "routeId", "routeLongName", "routeShortName", "routeTextColor"],
    );
  });
  it("sentido inexistente → lista vazia; rota inexistente → 404", () => {
    expect(getStopsByRouteId(feed, "9", 5).stops).toEqual([]);
    fails(() => getStopsByRouteId(feed, "99", 0), 404);
  });
});

describe("getRouteTrips", () => {
  it("só viagens com serviço hoje, com HH:MM, ordenadas por sentido e saída", () => {
    const r = getRouteTrips(feed, "9", null, WED_NOON);
    expect(r.map((x) => x.tripId)).toEqual(["0short", "0a", "0b", "0c", "1a", "1late"]);
    expect(r[1].stopTimes[0]).toEqual({ stopId: "A", arrival: "06:00", departure: "06:00" });
    expect(r[1]).toMatchObject({ directionId: 0, headsign: "Fim" });
  });
  it("não devolve viagens de dia útil no domingo", () => {
    const ids = getRouteTrips(feed, "9", null, SUN_NOON).map((x) => x.tripId);
    expect(ids).not.toContain("1a");
    expect(ids).toContain("1late");
  });
  it("filtra por sentido", () => {
    expect(getRouteTrips(feed, "9", 1, WED_NOON).map((x) => x.tripId)).toEqual(["1a", "1late"]);
  });
  it("usa a data de Fortaleza, não a UTC", () => {
    // 02:30Z de domingo = 23:30 de sábado em Fortaleza (sábado: sem 'wk')
    const satNight = new Date("2026-12-13T02:30:00Z");
    expect(getRouteTrips(feed, "9", 1, satNight).map((x) => x.tripId)).toEqual(["1late"]);
  });
  it("fora da validade do calendar não há viagens; rota inexistente → 404", () => {
    expect(getRouteTrips(feed, "9", null, new Date("2028-06-01T15:00:00Z"))).toEqual([]);
    fails(() => getRouteTrips(feed, "99", null, WED_NOON), 404);
  });
  it("mantém horários depois de 24h", () => {
    const late = getRouteTrips(feed, "9", 1, WED_NOON).find((x) => x.tripId === "1late")!;
    expect(late.stopTimes.map((s) => s.arrival)).toEqual(["23:50", "24:05", "24:15"]);
  });
});

describe("getTravelTime", () => {
  it("mín, mediana e máx em minutos, só das viagens do dia", () => {
    // A→C no sentido 0: 600, 720 e 840 s (a do serviço de 2025 fica de fora) → mín 10, mediana 12, máx 14
    expect(getTravelTime(feed, "9", "A", "C", 0, "2026-12-09")).toEqual({
      routeId: "9",
      from: "A",
      to: "C",
      trips: 3,
      minMinutes: 10,
      minutes: 12, // mediana 720 s
      maxMinutes: 14,
    });
  });
  it("mediana com valores repetidos e máximo por trecho", () => {
    // A→B no sentido 0: [300, 360, 420, 300] s (a viagem curta conta) → mediana 330 s = 6 min
    expect(getTravelTime(feed, "9", "A", "B", 0, "2026-12-09").minutes).toBe(6);
    expect(getTravelTime(feed, "9", "B", "C", 0, "2026-12-09").maxMinutes).toBe(7);
  });
  it("arredonda segundos para minutos", () => {
    const rounding = createStaticFeed([
      {
        ...synthetic,
        trips: [trip("r", 0, [t("A", "10:00:00"), t("B", "10:07:31")])], // 451 s = 7,5 min → 8
      },
    ]);
    expect(getTravelTime(rounding, "9", "A", "B", 0).minutes).toBe(8);
  });
  it("sem sentido considera os dois; não conta viagem na ordem inversa", () => {
    expect(getTravelTime(feed, "9", "C", "A", null, "2026-12-09").trips).toBe(2);
    fails(() => getTravelTime(feed, "9", "C", "A", 0, "2026-12-09"), 404);
  });
  it("usa chegada no destino menos saída da origem (24h+ ok)", () => {
    // 1late: C 23:50 → A 24:15 = 25 min; 1a: 07:00 → 07:10 = 10 min
    const r = getTravelTime(feed, "9", "C", "A", 1, "2026-12-09");
    expect([r.minMinutes, r.maxMinutes]).toEqual([10, 25]);
  });
  it("valida parâmetros como a API", () => {
    fails(() => getTravelTime(feed, "9", "", "C"), 400);
    fails(() => getTravelTime(feed, "9", "A", "A"), 400);
    fails(() => getTravelTime(feed, "9", "A", "D"), 404);
    fails(() => getTravelTime(feed, "99", "A", "C"), 404);
  });
});

describe("getStopTimetables", () => {
  it("sem sentido: grade por rota e sentido, horários ordenados em HH:MM", () => {
    const r = getStopTimetables(feed, "B", undefined, undefined, WED_NOON);
    expect(r.stop.stopId).toBe("B");
    expect(r.timetables).toEqual([
      { routeId: "8", directionId: 0, sentido: "Dê", horarios: ["12:30"] },
      { routeId: "9", directionId: 0, sentido: "Fim", horarios: ["06:05", "08:06", "12:07"] }, // 05:05 termina em B
      { routeId: "9", directionId: 1, sentido: "Começo", horarios: ["07:05", "24:05"] },
    ]);
  });
  it("não lista a chegada no ponto final como partida", () => {
    expect(getStopTimetables(feed, "C", undefined, undefined, WED_NOON).timetables).toEqual([
      expect.objectContaining({ directionId: 1 }),
    ]);
  });
  it("routeId filtra paradas compartilhadas", () => {
    const r = getStopTimetables(feed, "B", undefined, "8", WED_NOON);
    expect(r.timetables).toHaveLength(1);
    expect(r.timetables![0].routeId).toBe("8");
  });
  it("com sentido: próximas partidas a partir de agora (Fortaleza), incluindo exatamente agora", () => {
    // meio-dia em Fortaleza: em B, 12:07 (rota 9) e 12:30 (rota 8), ambas sentido 0
    const r = getStopTimetables(feed, "B", 0, undefined, WED_NOON);
    expect(r.nextDepartures).toEqual(["12:07", "12:30"]);
    expect(getStopTimetables(feed, "A", 0, undefined, WED_NOON).nextDepartures).toEqual(["12:00"]);
  });
  it("não depende do fuso do aparelho: 23:30Z é 20:30 em Fortaleza", () => {
    const r = getStopTimetables(feed, "B", 1, undefined, new Date("2026-12-09T23:30:00Z"));
    expect(r.nextDepartures).toEqual(["24:05"]); // 07:05 já passou; 24:05 ainda vem
  });
  it("respeita o limite (1..20, padrão 5) e o filtro de rota", () => {
    const early = new Date("2026-12-09T03:00:00Z"); // 00:00
    expect(getStopTimetables(feed, "B", 0, "9", early).nextDepartures).toHaveLength(3);
    expect(getStopTimetables(feed, "B", 0, "9", early, 2).nextDepartures).toEqual(["06:05", "08:06"]);
    expect(getStopTimetables(feed, "B", 0, "9", early, 0).nextDepartures).toHaveLength(3);
    expect(getStopTimetables(feed, "B", 0, "9", early, 999).nextDepartures).toHaveLength(3);
    expect(getStopTimetables(feed, "B", 0, "8", early).nextDepartures).toEqual(["12:30"]);
  });
  it("sem mais partidas hoje devolve lista vazia; parada inexistente → 404", () => {
    // 23:59 em Fortaleza: a parada D só tem 12:40, então não resta nada
    expect(getStopTimetables(feed, "D", 0, undefined, new Date("2026-12-10T02:59:00Z")).nextDepartures).toEqual([]);
    // 08:00 em Fortaleza: em B (sentido 1) já passou 07:05, só resta a de 24:05
    const morning = new Date("2026-12-09T11:00:00Z");
    expect(getStopTimetables(feed, "B", 1, undefined, morning).nextDepartures).toEqual(["24:05"]);
    fails(() => getStopTimetables(feed, "ZZ"), 404);
  });
});

describe("dados reais (Vlt Aeroporto)", () => {
  it("lista as 2 paradas nos dois sentidos", () => {
    expect(getStopsByRouteId(real, "7", 0).stops.map((s) => s.stopId)).toEqual(["66", "65"]);
    expect(getStopsByRouteId(real, "7", 1).stops.map((s) => s.stopId)).toEqual(["65", "66"]);
    expect(getTravelTime(real, "7", "66", "65", 0).minutes).toBe(10);
  });
});
