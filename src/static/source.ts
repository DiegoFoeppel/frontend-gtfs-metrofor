/**
 * Fonte de dados do app: `VITE_DATA_SOURCE=api` (padrão) usa o backend; `static` lê os
 * JSON por cidade de `public/data/` e responde com as consultas de `queries.ts`.
 * Os services chamam `withStaticFeed` só no modo estático; o modo `api` não passa por aqui.
 */
import { createStaticFeed, type StaticFeed } from "./queries";
import { validateStaticCityData } from "./validate";
import type { StaticCityData } from "./types";

export const STATIC_CITIES = ["fortaleza", "sobral", "cariri"] as const;

export type DataSource = "api" | "static";

/** Lido a cada chamada (e não na carga do módulo) para os testes poderem trocar o valor. */
export function getDataSource(): DataSource {
  return import.meta.env.VITE_DATA_SOURCE === "static" ? "static" : "api";
}

export const isStaticSource = () => getDataSource() === "static";

type Fetcher = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

/** Baixa e valida os JSON das 3 cidades e monta o índice. Falha com mensagem clara se algo estiver errado. */
export async function loadStaticFeed(
  baseUrl: string = import.meta.env.BASE_URL,
  fetcher: Fetcher = (url) => fetch(url),
): Promise<StaticFeed> {
  const cities = await Promise.all(
    STATIC_CITIES.map(async (city) => {
      const url = `${baseUrl}data/${city}.json`;
      const res = await fetcher(url);
      if (!res.ok) throw new Error(`Falha ao carregar ${url} (HTTP ${res.status})`);
      const data = (await res.json()) as StaticCityData;
      let errors: string[];
      try {
        errors = validateStaticCityData(data);
      } catch {
        errors = ["formato inesperado"]; // objeto sem as listas esperadas
      }
      if (errors.length) throw new Error(`${url} inválido: ${errors.slice(0, 3).join("; ")}`);
      return data;
    }),
  );
  return createStaticFeed(cities);
}

let cached: Promise<StaticFeed> | null = null;

/** Carrega uma vez por sessão; se falhar, a próxima chamada tenta de novo. */
export function getStaticFeed(): Promise<StaticFeed> {
  cached ??= loadStaticFeed().catch((e) => {
    cached = null;
    throw e;
  });
  return cached;
}

/**
 * Começa a baixar os JSON assim que o app abre (antes do primeiro render), só no modo estático.
 * Erros aqui são ignorados: a primeira consulta que precisar do feed repete a carga e mostra o erro.
 */
export function prefetchStaticFeed(): void {
  if (isStaticSource()) getStaticFeed().catch(() => {});
}

export async function withStaticFeed<T>(fn: (feed: StaticFeed) => T): Promise<T> {
  return fn(await getStaticFeed());
}

/** Só para testes. */
export function resetStaticFeedCache() {
  cached = null;
}
