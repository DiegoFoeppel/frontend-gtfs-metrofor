/**
 * Cidades sem GTFS (ITDP Brasil — MobiliDADOS): tipos, carga e o que a tela deriva deles.
 * O formato é definido no backend (`src/static/itdp.ts`); não se mistura com os feeds.
 */
export const ITDP_SCHEMA_VERSION = 1;

export type ItdpMode = "metro" | "train" | "vlt" | "monorail";
export type ItdpStatus = "operating" | "construction" | "planned" | "closed" | "cancelled";

/** [lon, lat] */
type Position = [number, number];

type ItdpItem = { mode: ItdpMode; status: ItdpStatus; year: number | null };

/** Um trecho; a mesma linha pode ter vários, com situações diferentes. */
export type ItdpSegment = ItdpItem & { name: string; coordinates: Position[] };

export type ItdpStation = ItdpItem & {
  name: string;
  line: string;
  terminal: boolean;
  position: Position;
};

export type ItdpCity = {
  id: string;
  name: string;
  bounds: [number, number, number, number];
  lines: ItdpSegment[];
  stations: ItdpStation[];
};

export type ItdpData = { schemaVersion: number; cities: ItdpCity[] };

export async function loadItdp(baseUrl: string = import.meta.env.BASE_URL): Promise<ItdpData> {
  const url = `${baseUrl}data/itdp.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Falha ao carregar ${url} (HTTP ${res.status})`);
  const data = (await res.json()) as ItdpData;
  if (data.schemaVersion !== ITDP_SCHEMA_VERSION || !Array.isArray(data.cities)) {
    throw new Error(`${url} em formato inesperado`);
  }
  return data;
}

/** Cores por tipo de transporte: o ITDP não traz a cor das linhas. */
export const MODES: Record<ItdpMode, { label: string; color: string }> = {
  metro: { label: "Metrô", color: "#3b82f6" },
  train: { label: "Trem", color: "#f59e0b" },
  vlt: { label: "VLT", color: "#22c55e" },
  monorail: { label: "Monotrilho", color: "#a855f7" },
};

export const STATUS_LABELS: Record<ItdpStatus, string> = {
  operating: "Em operação",
  construction: "Em obras",
  planned: "Planejada",
  closed: "Desativada",
  cancelled: "Cancelada",
};

/** Sem `showAll`, só o que está em operação. */
export const isVisible = (item: ItdpItem, showAll: boolean) =>
  showAll || item.status === "operating";

export type ItdpLine = {
  key: string;
  name: string;
  mode: ItdpMode;
  statuses: ItdpStatus[];
  segments: ItdpSegment[];
};

const MODE_ORDER = Object.keys(MODES) as ItdpMode[];
const compareNames = (a: string, b: string) => a.localeCompare(b, "pt-BR", { numeric: true });
const byModeAndName = (a: { mode: ItdpMode; name: string }, b: { mode: ItdpMode; name: string }) =>
  MODE_ORDER.indexOf(a.mode) - MODE_ORDER.indexOf(b.mode) || compareNames(a.name, b.name);

/** Junta os trechos de cada linha (há "Linha 1" de metrô e de VLT: o tipo entra na chave). */
export function itdpLines(segments: ItdpSegment[]): ItdpLine[] {
  const lines = new Map<string, ItdpLine>();
  for (const segment of segments) {
    const key = `${segment.mode}|${segment.name}`;
    const line = lines.get(key) ?? {
      key,
      name: segment.name,
      mode: segment.mode,
      statuses: [],
      segments: [],
    };
    line.segments.push(segment);
    if (!line.statuses.includes(segment.status)) line.statuses.push(segment.status);
    lines.set(key, line);
  }
  return [...lines.values()].sort(byModeAndName);
}

/**
 * Estações que o ITDP liga à linha pelo nome ("Ramal Japeri" no traçado é "Japeri" nas estações).
 * Pode vir vazia ou incompleta, porque os nomes nem sempre batem.
 */
export function stationsOfLine(line: ItdpLine, stations: ItdpStation[]): ItdpStation[] {
  const name = line.name.replace(/^Ramal /, "");
  return stationGroups(stations).find((g) => g.key === `${line.mode}|${name}`)?.stations ?? [];
}

/** Todos os trechos visíveis, de todas as cidades, com a linha de cada um. */
export function itdpSegments(cities: ItdpCity[], showAll: boolean) {
  return cities.flatMap((city) =>
    itdpLines(city.lines.filter((l) => isVisible(l, showAll))).flatMap((line) =>
      line.segments.map((segment) => ({
        cityId: city.id,
        line,
        segment,
      })),
    ),
  );
}

/** Camadas do mapa com as linhas destas cidades; cada feição traz `name` e `color`. */
export const ITDP_LINE_LAYERS = ["itdp-lines-solid", "itdp-lines-dashed"];

export type StationGroup = { key: string; name: string; mode: ItdpMode; stations: ItdpStation[] };

/**
 * Estações pelo nome de corredor que o ITDP dá a cada uma (nem sempre é o nome de um traçado, e a
 * ordem do arquivo não é a do trajeto: por isso ordem alfabética). "A / B" entra nas duas.
 */
export function stationGroups(stations: ItdpStation[]): StationGroup[] {
  const groups = new Map<string, StationGroup>();
  for (const station of stations) {
    for (const part of station.line.split("/")) {
      const name = part.trim() === "NA" ? "Outras" : part.trim();
      const key = `${station.mode}|${name}`;
      const group = groups.get(key) ?? { key, name, mode: station.mode, stations: [] };
      group.stations.push(station);
      groups.set(key, group);
    }
  }
  for (const group of groups.values()) {
    group.stations.sort((a, b) => compareNames(a.name, b.name));
  }
  return [...groups.values()].sort(byModeAndName);
}
