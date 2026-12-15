/**
 * Cidades sem GTFS: só linhas e estações, do `public/data/itdp.json` (gerado pelo backend).
 * A lista fica aqui para o seletor não precisar baixar o arquivo; um teste confere com os dados.
 * Niterói fica de fora porque ainda não tem nada em operação.
 */
export const ITDP_CITIES = [
  { value: "belo-horizonte", label: "Belo Horizonte" },
  { value: "brasilia", label: "Brasília" },
  { value: "joao-pessoa", label: "João Pessoa" },
  { value: "maceio", label: "Maceió" },
  { value: "natal", label: "Natal" },
  { value: "porto-alegre", label: "Porto Alegre" },
  { value: "rio-de-janeiro", label: "Rio de Janeiro" },
  { value: "salvador", label: "Salvador" },
  { value: "santos", label: "Santos" },
  { value: "sao-paulo", label: "São Paulo" },
  { value: "teresina", label: "Teresina" },
] as const;

export type ItdpCityId = (typeof ITDP_CITIES)[number]["value"];

export const isItdpCity = (value: unknown): value is ItdpCityId =>
  ITDP_CITIES.some((c) => c.value === value);
