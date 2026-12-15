import { describe, expect, it } from "vitest";
import { ITDP_CITIES } from "@/config/itdpCities";
import { CITY_VALUES } from "@/config/cities";
import { ITDP_SCHEMA_VERSION, itdpLines, stationGroups, stationsOfLine, type ItdpData, type ItdpStation } from "./itdp";

const raw = import.meta.glob("../../public/data/itdp.json", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;
const data = JSON.parse(Object.values(raw)[0]) as ItdpData;

const station = (name: string, line: string): ItdpStation => ({
  name,
  line,
  mode: "metro",
  status: "operating",
  year: null,
  terminal: false,
  position: [0, 0],
});

describe("public/data/itdp.json", () => {
  it("está no formato esperado", () => {
    expect(data.schemaVersion).toBe(ITDP_SCHEMA_VERSION);
  });

  it("o seletor tem as cidades com algo em operação, sem repetir as que têm GTFS", () => {
    const operating = data.cities.filter((c) => c.stations.some((s) => s.status === "operating"));
    expect(ITDP_CITIES.map((c) => [c.value, c.label])).toEqual(operating.map((c) => [c.id, c.name]));
    expect(ITDP_CITIES.filter((c) => (CITY_VALUES as readonly string[]).includes(c.value))).toEqual([]);
  });
});

describe("agrupamentos", () => {
  it("junta os trechos da linha e não mistura tipos com o mesmo nome", () => {
    const rio = data.cities.find((c) => c.id === "rio-de-janeiro")!;
    const lines = itdpLines(rio.lines);
    expect(lines.filter((l) => l.name === "Linha 1").map((l) => l.mode)).toEqual(["metro", "vlt"]);
    expect(lines.flatMap((l) => l.segments)).toHaveLength(rio.lines.length);
  });

  it("liga estações à linha pelo nome, sem o \"Ramal\" do traçado", () => {
    const line = { key: "metro|Ramal L1", name: "Ramal L1", mode: "metro" as const, statuses: [], segments: [] };
    expect(stationsOfLine(line, [station("Luz", "L1"), station("X", "L2")]).map((s) => s.name)).toEqual(["Luz"]);
  });

  it("põe a estação de \"A / B\" nas duas linhas, em ordem alfabética, e trata NA", () => {
    const groups = stationGroups([station("Sé", "L1 / L3"), station("Luz", "L1"), station("X", "NA")]);
    expect(groups.map((g) => [g.name, g.stations.map((s) => s.name)])).toEqual([
      ["L1", ["Luz", "Sé"]],
      ["L3", ["Sé"]],
      ["Outras", ["X"]],
    ]);
  });
});
