/**
 * Definição única das cidades do app. Para adicionar uma: uma entrada aqui, o traçado em
 * `src/data/index.ts` (o TypeScript cobra) e o `public/data/<cidade>.json`, gerado pelo
 * backend (`src/static/cities.ts` lá, com o mesmo `value` e `cityId`).
 * A ordem da lista é a do seletor.
 */
export const CITIES = [
  { value: "fortaleza", cityId: "1", label: "Fortaleza", center: [-38.54, -3.73], zoom: 11.5 },
  { value: "sobral", cityId: "2", label: "Sobral", center: [-40.35, -3.69], zoom: 13.5 },
  { value: "cariri", cityId: "3", label: "Cariri", center: [-39.359892, -7.227816], zoom: 13 },
] as const;

export type City = (typeof CITIES)[number]["value"];

export const CITY_VALUES: readonly City[] = CITIES.map((c) => c.value);

export const DEFAULT_CITY: City = "fortaleza";

export const isCity = (value: unknown): value is City => CITY_VALUES.includes(value as City);

export const getCity = (value: City) => CITIES.find((c) => c.value === value)!;
