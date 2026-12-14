import { afterEach, describe, expect, it, vi } from "vitest";
import { availableCities, isAvailableCity, routeNotices } from "./cities";

afterEach(() => vi.unstubAllEnvs());

describe("cidades", () => {
  it("Recife só aparece no modo estático", () => {
    vi.stubEnv("VITE_DATA_SOURCE", "api");
    expect(availableCities().map((c) => c.value)).not.toContain("recife");
    expect(isAvailableCity("recife")).toBe(false);
    vi.stubEnv("VITE_DATA_SOURCE", "static");
    expect(isAvailableCity("recife")).toBe(true);
  });

  it("o aviso da Linha Centro vale só para ela e a partir da data", () => {
    expect(routeNotices("recife", ["METRO_CENTRO1"], "2026-12-14")).toHaveLength(1);
    expect(routeNotices("recife", ["METRO_SUL"], "2026-12-14")).toEqual([]);
    expect(routeNotices("recife", ["METRO_CENTRO1"], "2026-09-01")).toEqual([]);
  });
});
