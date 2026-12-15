/**
 * Paridade entre o modo estático e a API real.
 *
 * Não roda em `npm test`. Suba o backend (com o MESMO feed que gerou `public/data`)
 * e rode `npm run test:parity` (URL: `VITE_PARITY_API_URL` ou `VITE_API_URL`).
 * O jeito fácil é `npm run parity` no backend, que cuida do banco e da API.
 *
 * Diferenças esperadas e tratadas aqui:
 * - `directions[].label`: a API devolve o headsign cru (" Parangaba"); o JSON já vem sem espaços;
 * - `stop`: a API devolve todas as colunas; comparamos só os 5 campos que o app usa;
 * - ordem de viagens com a mesma saída é indefinida no SQL: comparamos a ordem pela chave
 *   (sentido, primeira saída) e o conteúdo por `tripId`;
 * - "agora" é lido em momentos diferentes: aceitamos o `now` de antes ou de depois da chamada.
 */
import { beforeAll, describe, expect, it } from "vitest";
import {
  createStaticFeed,
  getRouteTrips,
  type RouteTrip,
  getRoutes,
  getStops,
  getStopsByRouteId,
  getStopTimetables,
  getTravelTime,
  StaticQueryError,
} from "./queries";
import type { StaticCityData, StaticRoute, StaticStop } from "./types";

const API = String(import.meta.env.VITE_PARITY_API_URL ?? import.meta.env.VITE_API_URL ?? "http://localhost:3000").replace(/\/$/, "");

// Recife só existe no modo estático (não está no banco)
const raw = import.meta.glob(["../../public/data/*.json", "!../../public/data/recife.json", "!**/itdp.json"], {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;
const feed = createStaticFeed(Object.values(raw).map((r) => JSON.parse(r) as StaticCityData));

// ---------------------------------------------------------------- helpers

type ApiResponse<T> = { status: number; body: T };

async function api<T = Record<string, unknown>>(
  path: string,
  params: Record<string, string | number | undefined> = {},
): Promise<ApiResponse<T>> {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)]),
  ).toString();
  const res = await fetch(`${API}${path}${qs ? `?${qs}` : ""}`);
  return { status: res.status, body: (await res.json().catch(() => null)) as T };
}

/** Roda uma consulta estática e devolve status + corpo, como se fosse HTTP. */
function local<T>(fn: () => T): { status: number; body: T | null } {
  try {
    return { status: 200, body: fn() };
  } catch (e) {
    if (e instanceof StaticQueryError) return { status: e.status, body: null };
    throw e;
  }
}

/** Serialização com chaves ordenadas: dois valores iguais geram o mesmo texto. */
const canon = (v: unknown): string =>
  JSON.stringify(v, (_k, x) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b)))
      : x,
  ) ?? "undefined";
const isDeepStrictEqual = (a: unknown, b: unknown) => canon(a) === canon(b);

const diffs: string[] = [];
const short = (v: unknown) => JSON.stringify(v)?.slice(0, 240);
function check(label: string, apiValue: unknown, staticValue: unknown) {
  if (!isDeepStrictEqual(apiValue, staticValue)) {
    diffs.push(`${label}\n    API:      ${short(apiValue)}\n    estático: ${short(staticValue)}`);
  }
}
const flush = () => {
  const out = diffs.splice(0);
  expect(out, `${out.length} diferença(s):\n${out.join("\n")}`).toEqual([]);
};

type LineBody = { stops: unknown[]; directions: { id: number; label: string }[]; route: unknown };
type StopBody = { stop: Record<string, unknown>; timetables: unknown[]; nextDepartures: string[] };

const pick = (s: Record<string, unknown>) => ({
  stopId: s.stopId,
  stopName: s.stopName,
  stopCode: s.stopCode,
  stopLat: s.stopLat,
  stopLon: s.stopLon,
});
const trimDirections = (ds: { id: number; label: string }[]) =>
  ds.map((d) => ({ id: d.id, label: String(d.label).trim() }));

const routeIds = getRoutes(feed).map((r) => r.routeId);
const DIRS = [0, 1];

beforeAll(async () => {
  const res = await api("/api/routes/health").catch(() => null);
  if (!res || res.status !== 200) {
    throw new Error(`API não respondeu em ${API}. Suba o backend (npm run dev) com o mesmo feed dos JSON.`);
  }
});

// ------------------------------------------------------------------- testes

describe("paridade com a API", () => {
  it("rotas: mesmas rotas e campos", async () => {
    const { body } = await api<{ routes: StaticRoute[] }>("/api/routes");
    const apiById = new Map(body.routes.map((r) => [r.routeId, r]));
    check("ids das rotas", [...apiById.keys()].sort(), [...routeIds].sort());
    for (const r of getRoutes(feed)) check(`rota ${r.routeId}`, apiById.get(r.routeId), r);
    flush();
  });

  it("paradas: toda parada do estático existe na API com os mesmos dados", async () => {
    const { body } = await api<{ stops: StaticStop[] }>("/api/stops");
    const apiById = new Map(body.stops.map((s) => [s.stopId, s]));
    for (const s of getStops(feed)) check(`parada ${s.stopId}`, apiById.has(s.stopId) ? pick(apiById.get(s.stopId)!) : "ausente na API", s);
    // paradas que só existem na API (sem viagem) não entram nos JSON: só informativo
    const apiOnly = [...apiById.keys()].filter((id) => !feed.stopsById.has(id));
    check("paradas só na API", apiOnly, []);
    flush();
  });

  it("linha: paradas por sentido, sentidos e dados da rota", async () => {
    for (const routeId of routeIds) {
      for (const d of DIRS) {
        const a = await api<LineBody>(`/api/routes/${routeId}/stops`, { directionId: d });
        const s = local(() => getStopsByRouteId(feed, routeId, d));
        check(`rota ${routeId} sentido ${d}: status`, a.status, s.status);
        check(`rota ${routeId} sentido ${d}: paradas`, a.body.stops, s.body!.stops);
        check(`rota ${routeId} sentido ${d}: sentidos`, trimDirections(a.body.directions), s.body!.directions);
        check(`rota ${routeId} sentido ${d}: rota`, a.body.route, s.body!.route);
      }
    }
    flush();
  });

  it("viagens de hoje: mesmo conjunto e mesma ordem de saída", async () => {
    const key = (t: { directionId: number; stopTimes: { departure: string }[] }) => [t.directionId, t.stopTimes[0]?.departure];
    for (const routeId of routeIds) {
      for (const d of [undefined, 0, 1]) {
        const before = new Date();
        const a = await api<{ trips: RouteTrip[] }>(`/api/routes/${routeId}/trips`, { directionId: d });
        const after = new Date();
        const label = `rota ${routeId} sentido ${d ?? "todos"}`;
        const candidates = [before, after].map((now) => getRouteTrips(feed, routeId, d ?? null, now));
        // vale se bater com o "hoje" de antes ou de depois da chamada (virada de dia)
        const s = candidates.find((c) => isDeepStrictEqual(sortById(c), sortById(a.body.trips))) ?? candidates[0];
        check(`${label}: viagens`, sortById(a.body.trips), sortById(s));
        check(`${label}: ordem`, a.body.trips.map(key), s.map(key));
      }
    }
    flush();
  });

  it("tempo de viagem: todo par de paradas, com e sem sentido", async () => {
    let compared = 0;
    for (const routeId of routeIds) {
      const stopsByDir = DIRS.map((d) => getStopsByRouteId(feed, routeId, d).stops.map((s) => s.stopId));
      for (const ids of stopsByDir) {
        for (const from of ids) {
          for (const to of ids) {
            if (from === to) continue; // 400, coberto abaixo
            for (const d of [undefined, 0, 1]) {
              const a = await api(`/api/routes/${routeId}/travel-time`, { from, to, directionId: d });
              const s = local(() => getTravelTime(feed, routeId, from, to, d ?? null));
              const label = `rota ${routeId} ${from}->${to} sentido ${d ?? "todos"}`;
              check(`${label}: status`, a.status, s.status);
              if (a.status === 200 && s.status === 200) check(`${label}: corpo`, a.body, s.body);
              compared++;
            }
          }
        }
      }
    }
    expect(compared).toBeGreaterThan(500);
    flush();
  }, 300_000);

  it("tempo de viagem: erros de validação", async () => {
    const cases: [string, Record<string, string | undefined>, string][] = [
      ["from ausente", { to: "1" }, "9"],
      ["to ausente", { from: "1" }, "9"],
      ["from igual a to", { from: "1", to: "1" }, "9"],
      ["rota inexistente", { from: "1", to: "2" }, "9999"],
    ];
    for (const [name, p, routeId] of cases) {
      const a = await api(`/api/routes/${routeId}/travel-time`, p);
      const s = local(() => getTravelTime(feed, routeId, p.from ?? "", p.to ?? ""));
      check(name, a.status, s.status);
    }
    flush();
  });

  it("parada: grade completa, com e sem filtro de rota", async () => {
    for (const stop of getStops(feed)) {
      const routesAtStop = [undefined, ...new Set(feed.trips.filter((t) => t.stopTimes.some((x) => x[0] === stop.stopId)).map((t) => t.routeId))];
      for (const routeId of routesAtStop) {
        const a = await api<StopBody>(`/api/stops/${stop.stopId}/timetables`, { routeId });
        const s = local(() => getStopTimetables(feed, stop.stopId, undefined, routeId));
        const label = `parada ${stop.stopId} rota ${routeId ?? "todas"}`;
        check(`${label}: status`, a.status, s.status);
        check(`${label}: stop`, pick(a.body.stop), pick(s.body!.stop));
        check(`${label}: grade`, a.body.timetables, s.body!.timetables);
      }
    }
    flush();
  }, 120_000);

  it("parada: próximas partidas por sentido (limite padrão e next=20)", async () => {
    for (const stop of getStops(feed)) {
      for (const d of DIRS) {
        for (const next of [undefined, 20]) {
          const before = new Date();
          const a = await api<StopBody>(`/api/stops/${stop.stopId}/timetables`, { directionId: d, next });
          const after = new Date();
          const candidates = [before, after].map((now) => getStopTimetables(feed, stop.stopId, d, undefined, now, next));
          const s = candidates.find((c) => isDeepStrictEqual(c.nextDepartures, a.body.nextDepartures)) ?? candidates[0];
          const label = `parada ${stop.stopId} sentido ${d} next ${next ?? "padrão"}`;
          check(`${label}: próximas`, a.body.nextDepartures, s.nextDepartures);
          check(`${label}: stop`, pick(a.body.stop), pick(s.stop));
        }
      }
    }
    flush();
  }, 120_000);

  it("com data: grade e tempo de viagem, dentro e fora do calendário", async () => {
    for (const date of ["2026-12-12", "2030-01-07"]) {
      for (const stop of getStops(feed)) {
        const a = await api<StopBody>(`/api/stops/${stop.stopId}/timetables`, { date });
        const s = getStopTimetables(feed, stop.stopId, undefined, undefined, new Date(), 5, date);
        check(`parada ${stop.stopId} em ${date}: grade`, a.body.timetables, s.timetables);
      }
      for (const routeId of routeIds) {
        const [from, to] = getStopsByRouteId(feed, routeId, 0).stops.map((s) => s.stopId);
        const a = await api(`/api/routes/${routeId}/travel-time`, { from, to, date });
        const s = local(() => getTravelTime(feed, routeId, from, to, null, date));
        check(`rota ${routeId} em ${date}: status`, a.status, s.status);
        if (a.status === 200 && s.status === 200) check(`rota ${routeId} em ${date}: corpo`, a.body, s.body);
      }
    }
    flush();
  }, 120_000);

  it("erros: rota, parada e trechos inexistentes dão o mesmo status", async () => {
    const pairs: [string, number, () => unknown][] = [
      ["/api/routes/9999/stops", 404, () => getStopsByRouteId(feed, "9999", 0)],
      ["/api/routes/9999/trips", 404, () => getRouteTrips(feed, "9999")],
      ["/api/stops/9999/timetables", 404, () => getStopTimetables(feed, "9999")],
    ];
    for (const [path, status, fn] of pairs) {
      const a = await api(path);
      check(`${path}: API`, a.status, status);
      check(`${path}: estático`, local(fn).status, status);
    }
    flush();
  });
});

function sortById<T extends { tripId: string }>(trips: T[]): T[] {
  return [...trips].sort((x, y) => x.tripId.localeCompare(y.tripId));
}
