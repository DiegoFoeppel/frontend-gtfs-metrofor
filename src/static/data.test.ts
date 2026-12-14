import { describe, expect, it } from "vitest";
import type { StaticCityData } from "./types";
import { validateStaticCityData } from "./validate";
import { CITY_VALUES, getCity } from "@/config/cities";

// Os JSON são gerados pelo backend (`npm run export:static-json`); aqui só
// garantimos que o que foi commitado respeita o contrato.
const raw = import.meta.glob("../../public/data/*.json", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;

const load = (city: string) => {
  const key = Object.keys(raw).find((k) => k.endsWith(`/${city}.json`));
  if (!key) throw new Error(`public/data/${city}.json não encontrado`);
  return JSON.parse(raw[key]) as StaticCityData;
};

describe.each(CITY_VALUES)("public/data/%s.json", (city) => {
  const data = load(city);

  it("é válido e é da cidade certa", () => {
    expect(data.city).toBe(city);
    expect(data.cityId).toBe(getCity(city).cityId);
    expect(validateStaticCityData(data)).toEqual([]);
  });

  it("tem rotas, paradas e viagens", () => {
    expect(data.routes.length).toBeGreaterThan(0);
    expect(data.stops.length).toBeGreaterThan(0);
    expect(data.trips.length).toBeGreaterThan(0);
  });
});
