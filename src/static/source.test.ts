import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/api/axios";
import { getRoutes, getRouteTrips, getStopsByRouteId, getTravelTime } from "@/services/routesService";
import { getStops, getStopTimetables } from "@/services/stopsService";
import { getDataSource, getStaticFeed, loadStaticFeed, resetStaticFeedCache } from "./source";

const files = import.meta.glob("../../public/data/*.json", { eager: true, query: "?raw", import: "default" }) as Record<string, string>;
const bodyOf = (url: string) => {
  const hit = Object.entries(files).find(([k]) => url.endsWith(k.split("/").pop()!));
  return hit ? hit[1] : null;
};
const okFetch = vi.fn(async (url: string) => {
  const body = bodyOf(url);
  return { ok: body !== null, status: body ? 200 : 404, json: async () => JSON.parse(body ?? "null") };
});

// O .env local pode ligar o modo estático; os testes partem do padrão (api) e trocam por stub.
beforeEach(() => {
  vi.stubEnv("VITE_DATA_SOURCE", "api");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  okFetch.mockClear();
  resetStaticFeedCache();
});

describe("getDataSource", () => {
  it("padrão é api; só 'static' liga o modo estático", () => {
    expect(getDataSource()).toBe("api");
    vi.stubEnv("VITE_DATA_SOURCE", "static");
    expect(getDataSource()).toBe("static");
    vi.stubEnv("VITE_DATA_SOURCE", "qualquer");
    expect(getDataSource()).toBe("api");
  });
});

describe("loadStaticFeed", () => {
  it("carrega as 4 cidades pela base informada", async () => {
    const feed = await loadStaticFeed("/app/", okFetch);
    expect(okFetch.mock.calls.map((c) => c[0]).sort()).toEqual(["/app/data/cariri.json", "/app/data/fortaleza.json", "/app/data/recife.json", "/app/data/sobral.json"]);
    expect(feed.routes).toHaveLength(12);
  });

  it("erro de HTTP vira mensagem clara", async () => {
    await expect(loadStaticFeed("/", async () => ({ ok: false, status: 404, json: async () => null }))).rejects.toThrow(/HTTP 404/);
  });

  it("JSON inválido é rejeitado", async () => {
    await expect(loadStaticFeed("/", async () => ({ ok: true, status: 200, json: async () => ({ schemaVersion: 99 }) }))).rejects.toThrow(/inválido/);
  });
});

describe("getStaticFeed", () => {
  it("carrega uma vez e reaproveita; depois de falha, tenta de novo", async () => {
    vi.stubGlobal("fetch", async () => ({ ok: false, status: 500, json: async () => null }));
    await expect(getStaticFeed()).rejects.toThrow();
    vi.stubGlobal("fetch", okFetch);
    const a = await getStaticFeed();
    const b = await getStaticFeed();
    expect(a).toBe(b);
    expect(okFetch).toHaveBeenCalledTimes(4);
  });
});

describe("services", () => {
  it("modo api: usa o axios e não busca JSON", async () => {
    const get = vi.spyOn(api, "get").mockResolvedValue({ data: { routes: ["x"] } });
    vi.stubGlobal("fetch", okFetch);
    expect(await getRoutes()).toEqual(["x"]);
    expect(get).toHaveBeenCalledWith("/api/routes");
    expect(okFetch).not.toHaveBeenCalled();
  });

  it("modo static: responde pelos JSON sem chamar o axios", async () => {
    vi.stubEnv("VITE_DATA_SOURCE", "static");
    vi.stubGlobal("fetch", okFetch);
    const get = vi.spyOn(api, "get");

    const routes = await getRoutes();
    expect(routes).toHaveLength(12);
    expect((await getStops()).length).toBe(100);

    const line = await getStopsByRouteId("4", 0);
    expect(line.stops.length).toBeGreaterThan(5);
    expect(line.route.routeId).toBe("4");

    const trips = await getRouteTrips("4", 0);
    expect(Array.isArray(trips)).toBe(true);

    const [a, b] = [line.stops[0].stopId, line.stops[1].stopId];
    const tt = await getTravelTime("4", a, b, 0);
    expect(tt.minutes).toBeGreaterThan(0);

    const grid = await getStopTimetables(a, undefined, "4");
    expect(grid.stop.stopId).toBe(a);

    expect(get).not.toHaveBeenCalled();
  });

  it("modo static: erros de validação seguem com status", async () => {
    vi.stubEnv("VITE_DATA_SOURCE", "static");
    vi.stubGlobal("fetch", okFetch);
    await expect(getTravelTime("4", "53", "53", 0)).rejects.toMatchObject({ status: 400 });
    await expect(getStopsByRouteId("999", 0)).rejects.toMatchObject({ status: 404 });
  });
});

describe("prefetchStaticFeed", () => {
  it("modo api não baixa nada", async () => {
    const { prefetchStaticFeed } = await import("./source");
    vi.stubGlobal("fetch", okFetch);
    prefetchStaticFeed();
    expect(okFetch).not.toHaveBeenCalled();
  });

  it("modo static começa o download e a consulta seguinte reaproveita", async () => {
    const { prefetchStaticFeed } = await import("./source");
    vi.stubEnv("VITE_DATA_SOURCE", "static");
    vi.stubGlobal("fetch", okFetch);
    prefetchStaticFeed();
    expect(okFetch).toHaveBeenCalledTimes(4);
    await getRoutes();
    expect(okFetch).toHaveBeenCalledTimes(4);
  });

  it("falha no prefetch não gera erro não tratado e a próxima carga tenta de novo", async () => {
    const { prefetchStaticFeed } = await import("./source");
    vi.stubEnv("VITE_DATA_SOURCE", "static");
    vi.stubGlobal("fetch", async () => ({ ok: false, status: 500, json: async () => null }));
    prefetchStaticFeed();
    await new Promise((r) => setTimeout(r, 0));
    vi.stubGlobal("fetch", okFetch);
    expect(await getRoutes()).toHaveLength(12);
  });
});
