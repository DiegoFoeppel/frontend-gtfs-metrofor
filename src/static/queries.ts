/**
 * Consultas do modo estático: porte em TS puro do que o backend faz em SQL
 * (`queries.ts` e controllers), devolvendo o MESMO formato de resposta da API.
 * Nada aqui toca em rede nem em React; "agora" entra como parâmetro `now`.
 * Detalhes em `docs/static-mode.md`. A paridade com a API real é testada na Fase 4.
 */
import { nowMinutes, todayISO } from "@/lib/time";
import type { TravelTime } from "@/services/routesService";
import type {
  Direction,
  LineStopsResponse,
  Route,
  Stop,
  Timetable,
  Trip,
} from "@/types";
import type {
  StaticCityData,
  StaticRoute,
  StaticService,
  StaticStop,
  StaticTrip,
} from "./types";

/** Equivalente aos 400/404 da API (o modo `api` recebe isso como erro do axios). */
export class StaticQueryError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "StaticQueryError";
    this.status = status;
  }
}

export type StaticFeed = {
  routes: StaticRoute[];
  stops: StaticStop[];
  trips: StaticTrip[];
  routesById: Map<string, StaticRoute>;
  stopsById: Map<string, StaticStop>;
  servicesById: Map<string, StaticService>;
  tripsByRoute: Map<string, StaticTrip[]>;
};

/** Junta os JSON das cidades num índice único (as redes não se cruzam). */
export function createStaticFeed(cities: StaticCityData[]): StaticFeed {
  const routes = cities.flatMap((c) => c.routes);
  const stops = cities.flatMap((c) => c.stops);
  const trips = cities.flatMap((c) => c.trips);

  const tripsByRoute = new Map<string, StaticTrip[]>();
  for (const t of trips) {
    const list = tripsByRoute.get(t.routeId) ?? [];
    list.push(t);
    tripsByRoute.set(t.routeId, list);
  }

  return {
    routes,
    stops,
    trips,
    routesById: new Map(routes.map((r) => [r.routeId, r])),
    stopsById: new Map(stops.map((s) => [s.stopId, s])),
    servicesById: new Map(cities.flatMap((c) => c.services).map((s) => [s.serviceId, s])),
    tripsByRoute,
  };
}

const notFound = (what: string) => new StaticQueryError(404, `${what} not found`);

/** "HH:MM:SS" (aceita 24h+) → segundos desde a meia-noite. */
export const toSeconds = (time: string): number => {
  const [h, m, s] = time.split(":").map(Number);
  return h * 3600 + m * 60 + (s || 0);
};

/** Hora cheia em minutos, ignorando os segundos (como `minutesOfDay` do backend). */
const toMinutesOfDay = (time: string): number => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

const hhmm = (time: string) => time.slice(0, 5);

/** Dia da semana ISO com segunda = 0 … domingo = 6, para uma data "YYYY-MM-DD". */
const weekdayIndex = (iso: string) => (new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7;

/** O serviço roda nesta data? (intervalo do calendar + dia da semana) */
export function serviceRunsOn(service: StaticService | undefined, iso: string): boolean {
  if (!service) return false;
  return iso >= service.startDate && iso <= service.endDate && service.days[weekdayIndex(iso)];
}

// ---------------------------------------------------------------- /api/routes

/** `GET /api/routes` → `routes`. */
export function getRoutes(feed: StaticFeed): Route[] {
  return feed.routes.map((r) => ({ ...r }));
}

/** `GET /api/stops` → `stops`. */
export function getStops(feed: StaticFeed): Stop[] {
  return feed.stops.map((s) => ({ ...s }));
}

const directionsOf = (trips: StaticTrip[]): Direction[] => {
  const seen = new Set<string>();
  const out: Direction[] = [];
  for (const t of trips) {
    const key = `${t.directionId}|${t.headsign}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ id: t.directionId, label: t.headsign });
  }
  return out.sort((a, b) => a.id - b.id); // sort estável: empate mantém a ordem do feed
};

/**
 * `GET /api/routes/:routeId/stops?directionId=` — paradas na ordem da viagem mais
 * completa do sentido, os sentidos disponíveis e os dados da rota.
 */
export function getStopsByRouteId(
  feed: StaticFeed,
  routeId: string,
  directionId = 0,
): LineStopsResponse & { route: Pick<StaticRoute, "routeId" | "routeShortName" | "routeLongName" | "routeColor" | "routeDesc" | "routeTextColor"> } {
  const r = feed.routesById.get(routeId);
  if (!r) throw notFound("route");

  const trips = feed.tripsByRoute.get(routeId) ?? [];

  let best: StaticTrip | null = null;
  for (const t of trips) {
    if (t.directionId !== directionId) continue;
    if (!best || t.stopTimes.length > best.stopTimes.length) best = t;
  }

  const stops: Stop[] = (best?.stopTimes ?? []).map(([stopId]) => {
    const s = feed.stopsById.get(stopId)!;
    return {
      stopId: s.stopId,
      stopName: s.stopName,
      stopCode: s.stopCode,
      stopLat: s.stopLat,
      stopLon: s.stopLon,
    };
  });

  return {
    directions: directionsOf(trips),
    stops,
    route: {
      routeId: r.routeId,
      routeShortName: r.routeShortName,
      routeLongName: r.routeLongName.trim(),
      routeColor: r.routeColor,
      routeDesc: r.routeDesc,
      routeTextColor: r.routeTextColor,
    },
  };
}

export type RouteTrip = Trip & { directionId: number; headsign: string };

/**
 * `GET /api/routes/:routeId/trips?directionId=` — viagens que rodam hoje
 * (calendar, data de Fortaleza), com "HH:MM" em cada parada.
 */
export function getRouteTrips(
  feed: StaticFeed,
  routeId: string,
  directionId: number | null = null,
  now: Date = new Date(),
): RouteTrip[] {
  if (!feed.routesById.has(routeId)) throw notFound("route");
  const today = todayISO(now);

  const firstDeparture = (t: StaticTrip) =>
    t.stopTimes.reduce((min, s) => (s[2] < min ? s[2] : min), t.stopTimes[0][2]);

  return (feed.tripsByRoute.get(routeId) ?? [])
    .filter(
      (t) =>
        (directionId === null || t.directionId === directionId) &&
        tripRunsOn(feed, t, today),
    )
    .sort(
      (a, b) =>
        a.directionId - b.directionId ||
        (firstDeparture(a) < firstDeparture(b) ? -1 : firstDeparture(a) > firstDeparture(b) ? 1 : 0),
    )
    .map((t) => ({
      tripId: t.tripId,
      directionId: t.directionId,
      headsign: t.headsign,
      stopTimes: t.stopTimes.map(([stopId, arrival, departure]) => ({
        stopId,
        arrival: hhmm(arrival),
        departure: hhmm(departure),
      })),
    }));
}

/** Mesma validação da API (400). */
function assertIsoDate(value: string) {
  const d = new Date(`${value}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(d.getTime()) || !d.toISOString().startsWith(value)) {
    throw new StaticQueryError(400, "date must be YYYY-MM-DD");
  }
}

const tripRunsOn = (feed: StaticFeed, trip: StaticTrip, iso: string) =>
  serviceRunsOn(feed.servicesById.get(trip.serviceId), iso);

const median = (sorted: number[]): number => {
  const mid = (sorted.length - 1) / 2; // percentile_cont(0.5): interpola entre os dois centrais
  const lo = Math.floor(mid);
  const hi = Math.ceil(mid);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (mid - lo);
};

/**
 * `GET /api/routes/:routeId/travel-time?from=&to=&directionId=` — tempo direto
 * (sem baldeação) entre duas paradas, de chegada em `to` menos saída de `from`,
 * na mesma viagem. Só viagens que rodam em `date` (padrão: hoje).
 */
export function getTravelTime(
  feed: StaticFeed,
  routeId: string,
  from: string,
  to: string,
  directionId: number | null = null,
  date: string = todayISO(),
): TravelTime & { routeId: string; from: string; to: string } {
  assertIsoDate(date);
  if (!from || !to) throw new StaticQueryError(400, "from and to are required");
  if (from === to) throw new StaticQueryError(400, "from and to must be different");

  const seconds: number[] = [];
  for (const t of feed.tripsByRoute.get(routeId) ?? []) {
    if (directionId !== null && t.directionId !== directionId) continue;
    if (!tripRunsOn(feed, t, date)) continue;
    for (let i = 0; i < t.stopTimes.length; i++) {
      if (t.stopTimes[i][0] !== from) continue;
      for (let j = i + 1; j < t.stopTimes.length; j++) {
        if (t.stopTimes[j][0] !== to) continue;
        seconds.push(toSeconds(t.stopTimes[j][1]) - toSeconds(t.stopTimes[i][2]));
      }
    }
  }

  if (seconds.length === 0) {
    throw notFound("direct trip between these stops on this route");
  }

  seconds.sort((a, b) => a - b);
  return {
    routeId,
    from,
    to,
    trips: seconds.length,
    minMinutes: Math.round(seconds[0] / 60),
    minutes: Math.round(median(seconds) / 60),
    maxMinutes: Math.round(seconds[seconds.length - 1] / 60),
  };
}

// --------------------------------------------------------------- /api/stops/:id

type StopTimetablesResponse = { stop: Stop } & (
  | { timetables: Timetable[]; nextDepartures?: undefined }
  | { nextDepartures: string[]; timetables?: undefined }
);

/**
 * `GET /api/stops/:stopId/timetables`
 * - sem `directionId`: grade completa por rota/sentido (`timetables`);
 * - com `directionId`: próximas partidas a partir de agora, em Fortaleza
 *   (`nextDepartures`, `next` de 1 a 20, padrão 5).
 * Nos dois casos só entram as viagens que rodam em `date` (padrão: hoje), e só
 * partidas: a parada final de cada viagem fica de fora.
 * `routeId` filtra paradas compartilhadas (ex.: Sobral, rotas 4 e 5).
 */
export function getStopTimetables(
  feed: StaticFeed,
  stopId: string,
  directionId?: number,
  routeId?: string,
  now: Date = new Date(),
  next = 5,
  date: string = todayISO(now),
): StopTimetablesResponse {
  assertIsoDate(date);
  const stop = feed.stopsById.get(stopId);
  if (!stop) throw notFound("stop");

  // passagens desta parada, com a viagem de origem
  const passes: { trip: StaticTrip; departure: string }[] = [];
  for (const trip of feed.trips) {
    if (routeId && trip.routeId !== routeId) continue;
    if (!tripRunsOn(feed, trip, date)) continue;
    // a última parada da viagem é só chegada: não dá para embarcar ali
    for (const [id, , departure] of trip.stopTimes.slice(0, -1)) {
      if (id === stopId) passes.push({ trip, departure });
    }
  }

  if (directionId === undefined || directionId === null) {
    const groups = new Map<string, Timetable & { times: string[] }>();
    for (const { trip, departure } of passes) {
      const key = `${trip.routeId}|${trip.directionId}|${trip.headsign}`;
      const g =
        groups.get(key) ??
        { routeId: trip.routeId, directionId: trip.directionId, sentido: trip.headsign, horarios: [], times: [] };
      g.times.push(departure);
      groups.set(key, g);
    }
    const timetables = [...groups.values()]
      .map(({ times, ...g }) => ({
        ...g,
        horarios: times.sort().map(hhmm),
      }))
      .sort(
        (a, b) =>
          (a.routeId < b.routeId ? -1 : a.routeId > b.routeId ? 1 : 0) || a.directionId - b.directionId,
      );
    return { stop: { ...stop }, timetables };
  }

  const limit = Math.min(Math.max(Math.trunc(next) || 5, 1), 20);
  const current = nowMinutes(now);
  const nextDepartures = passes
    .filter(({ trip, departure }) => trip.directionId === directionId && toMinutesOfDay(departure) >= current)
    .map(({ departure }) => departure)
    .sort()
    .slice(0, limit)
    .map(hhmm);
  return { stop: { ...stop }, nextDepartures };
}
