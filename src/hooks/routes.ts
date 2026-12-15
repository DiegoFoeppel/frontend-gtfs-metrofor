import { useQueries, useQuery } from "@tanstack/react-query";
import type { Route } from "@/types";
import { isStaticSource } from "@/static/source";
import { getRoutes, getRouteTrips, getStopsByRouteId, getTravelTime } from "../services/routesService";

export const useRoutes = () =>
  useQuery({
    queryKey: ["routes"],
    queryFn: getRoutes,
    // modo estático: os dados vêm do JSON já em memória e não mudam na sessão
    staleTime: isStaticSource() ? Infinity : undefined,
  });

export const useStopsByRouteId = (routeId: string, direction: number) => {
  return useQuery({
    // queryKey: ["route-stops", routeId, direction],
    queryKey: ["route-stops", routeId, direction],
    queryFn: () => getStopsByRouteId(routeId, direction),
  });
};

/**
 * Linhas que passam na estação, em qualquer dia (a grade só traz as que rodam na data).
 * Usa as paradas de cada linha da cidade, nos dois sentidos.
 */
export const useStopRoutes = (stopId: string | string[], cityId: string): Route[] => {
  const ids = [stopId].flat();
  const { data } = useRoutes();
  const routes = ((data ?? []) as Route[]).filter((r) => r.cityId === cityId);
  const results = useQueries({
    queries: routes.flatMap((r) =>
      [0, 1].map((direction) => ({
        queryKey: ["route-stops", r.routeId, direction],
        queryFn: () => getStopsByRouteId(r.routeId, direction),
        staleTime: isStaticSource() ? Infinity : undefined,
      })),
    ),
  });
  return routes.filter((_, i) =>
    [results[2 * i], results[2 * i + 1]].some((result) =>
      (result?.data?.stops as { stopId: string }[] | undefined)?.some((s) => ids.includes(s.stopId)),
    ),
  );
};

/** Viagens de hoje; a data na chave refaz a busca na virada do dia. */
export const useRouteTrips = (
  routeId: string,
  direction: number,
  date: string,
  enabled: boolean,
) =>
  useQuery({
    queryKey: ["route-trips", routeId, direction, date],
    queryFn: () => getRouteTrips(routeId, direction),
    enabled,
    staleTime: Infinity, // feed estático
  });

export const useTravelTime = (
  routeId: string,
  from: string | null,
  to: string | null,
  direction: number,
  date: string,
) =>
  useQuery({
    queryKey: ["travel-time", routeId, from, to, direction, date],
    queryFn: () => getTravelTime(routeId, from!, to!, direction, date),
    enabled: !!from && !!to,
    staleTime: Infinity, // feed estático: o tempo previsto não muda durante a sessão
    retry: false,
  });
