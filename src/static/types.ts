/**
 * Contrato do JSON do modo estático (um arquivo por cidade).
 *
 * Gerado pelo backend (`export:static-json`, Fase 2) e lido por `src/static/*`
 * (Fase 3). Os dois repos são separados: qualquer mudança aqui exige subir
 * `STATIC_SCHEMA_VERSION` e atualizar a cópia dos tipos no gerador.
 * Detalhes e decisões em `docs/static-mode.md`.
 */
import type { City, Route, Stop } from "@/types";

export const STATIC_SCHEMA_VERSION = 1;

/** Mesmos campos que `GET /api/routes` devolve; `stopCount` vem sempre preenchido. */
export type StaticRoute = Omit<Route, "stopCount"> & { stopCount: number };

/** Mesmos 5 campos que o frontend usa de `GET /api/stops`. */
export type StaticStop = Stop;

/** Linha do `calendar.txt`; datas em "YYYY-MM-DD" (comparáveis como texto). */
export type StaticService = {
  serviceId: string;
  /** Índice 0 = segunda … 6 = domingo (ISO). */
  days: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
  startDate: string;
  endDate: string;
};

/**
 * Passagem de uma viagem por uma parada: `[stopId, arrival, departure]`.
 * Horários em "HH:MM:SS" como no GTFS (podem passar de 24:00:00), nunca vazios:
 * se o feed trouxer só um dos dois, o gerador copia no outro.
 */
export type StaticStopTime = [stopId: string, arrival: string, departure: string];

export type StaticTrip = {
  tripId: string;
  routeId: string;
  directionId: number;
  /** Já sem espaços nas pontas (o feed traz " Parangaba"). */
  headsign: string;
  serviceId: string;
  /** Em ordem de `stop_sequence`; a sequência em si não é guardada. */
  stopTimes: StaticStopTime[];
};

export type StaticFeedInfo = {
  version: string;
  startDate: string;
  endDate: string;
};

export type StaticCityData = {
  schemaVersion: typeof STATIC_SCHEMA_VERSION;
  city: City;
  /** `city_id` do banco/API ("1" Fortaleza, "2" Sobral, "3" Cariri); não existe no GTFS. */
  cityId: string;
  feed: StaticFeedInfo;
  services: StaticService[];
  routes: StaticRoute[];
  /** Só as paradas usadas por viagens desta cidade. */
  stops: StaticStop[];
  trips: StaticTrip[];
};
