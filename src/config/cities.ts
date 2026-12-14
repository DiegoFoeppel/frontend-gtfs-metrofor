/**
 * Definição única das cidades do app. Para adicionar uma: uma entrada aqui, o traçado em
 * `src/data/index.ts` (o TypeScript cobra) e o `public/data/<cidade>.json`, gerado pelo
 * backend (`src/static/cities.ts` lá, com o mesmo `value` e `cityId`).
 * A ordem da lista é a do seletor.
 */

/** Aviso que vale para datas "YYYY-MM-DD" entre `from` e `until` (sem um deles, aberto). */
export type Notice = { text: string; from?: string; until?: string };

export type CityDefinition = {
  value: string;
  cityId: string;
  label: string;
  center: readonly [number, number];
  zoom: number;
  /** só existe nos JSON do modo estático (não está no banco) */
  staticOnly?: boolean;
  /** textos de domingo quando não é simplesmente "não há operação" */
  sunday?: { short: string; long: string; extra?: Notice };
  /** avisos que valem só para algumas linhas */
  routeNotices?: readonly (Notice & { routeIds: readonly string[] })[];
};

export const CITIES = [
  { value: "fortaleza", cityId: "1", label: "Fortaleza", center: [-38.54, -3.73], zoom: 11.5 },
  { value: "sobral", cityId: "2", label: "Sobral", center: [-40.35, -3.69], zoom: 13.5 },
  { value: "cariri", cityId: "3", label: "Cariri", center: [-39.359892, -7.227816], zoom: 13 },
  {
    value: "recife",
    cityId: "4",
    label: "Recife",
    center: [-34.95, -8.11],
    zoom: 11,
    staticOnly: true,
    sunday: {
      short: "Sem horários de domingo",
      long: "Não temos os horários de domingo. Confira com a CBTU.",
      extra: {
        text: "Em dezembro de 2026 o metrô está abrindo aos domingos, das 5h às 22h.",
        from: "2026-12-01",
        until: "2026-12-31",
      },
    },
    routeNotices: [
      {
        routeIds: ["METRO_CENTRO1", "METRO_CENTRO2"],
        text: "Por causa de obras, a Linha Centro está fechando às 22h. Os horários depois disso podem não valer.",
        from: "2026-09-28",
      },
    ],
  },
] as const satisfies readonly CityDefinition[];

export type City = (typeof CITIES)[number]["value"];

/** Todas as cidades, inclusive as que o modo `api` não tem. */
export const CITY_VALUES: readonly City[] = CITIES.map((c) => c.value);

export const DEFAULT_CITY: City = "fortaleza";

export const getCity = (value: City): CityDefinition & { value: City } =>
  CITIES.find((c) => c.value === value)!;

/** Cidades que a fonte de dados atual tem (lido a cada chamada, para os testes trocarem). */
export const availableCities = () =>
  CITIES.filter(
    (c) => import.meta.env.VITE_DATA_SOURCE === "static" || !getCity(c.value).staticOnly,
  );

export const isAvailableCity = (value: unknown): value is City =>
  availableCities().some((c) => c.value === value);

export const DEFAULT_SUNDAY = {
  short: "Sem operação aos domingos",
  long: "Não há operação aos domingos.",
};

export const noticeApplies = (notice: Notice, date: string) =>
  (!notice.from || date >= notice.from) && (!notice.until || date <= notice.until);

/** Textos dos avisos de linha que valem para alguma das rotas na data. */
export const routeNotices = (city: City, routeIds: readonly string[], date: string) =>
  (getCity(city).routeNotices ?? [])
    .filter((n) => noticeApplies(n, date) && n.routeIds.some((id) => routeIds.includes(id)))
    .map((n) => n.text);
