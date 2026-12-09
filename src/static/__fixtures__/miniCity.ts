import type { StaticCityData } from "../types";

/** Recorte real do feed (Vlt Aeroporto, rota 7), para testes sem o JSON completo. */
export const miniCity: StaticCityData = {
  schemaVersion: 1,
  city: "fortaleza",
  cityId: "1",
  feed: { version: "1.0", startDate: "2026-01-01", endDate: "2027-12-31" },
  services: [
    {
      serviceId: "1",
      days: [true, true, true, true, true, true, true],
      startDate: "2026-01-01",
      endDate: "2027-12-31",
    },
  ],
  routes: [
    {
      routeId: "7",
      agencyId: "1",
      cityId: "1",
      routeShortName: null,
      routeLongName: "Vlt Aeroporto",
      routeDesc: "Expedicionários - Aeroporto",
      routeType: 0,
      routeUrl: "https://www.ce.gov.br/metrofor/",
      routeColor: "5b54a4",
      routeTextColor: "FFFFFF",
      stopCount: 2,
    },
  ],
  stops: [
    { stopId: "65", stopCode: "AEP", stopName: "Aeroporto", stopLat: -3.780111, stopLon: -38.541842 },
    { stopId: "66", stopCode: "EXA", stopName: "Expedicionarios - Ae", stopLat: -3.771941, stopLon: -38.543699 },
  ],
  trips: [
    {
      tripId: "7001",
      routeId: "7",
      directionId: 0,
      headsign: "Aeroporto",
      serviceId: "1",
      stopTimes: [
        ["66", "07:00:00", "07:00:00"],
        ["65", "07:10:00", "07:10:00"],
      ],
    },
    {
      tripId: "7101",
      routeId: "7",
      directionId: 1,
      headsign: "Expedicionários",
      serviceId: "1",
      stopTimes: [
        ["65", "07:15:00", "07:15:00"],
        ["66", "07:25:00", "07:25:00"],
      ],
    },
  ],
};
