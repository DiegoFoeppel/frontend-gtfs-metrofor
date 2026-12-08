import { useQueries, useQuery } from "@tanstack/react-query";
import { getRoutes, getStopsByRouteId, getTravelTime } from "../services/routesService";

export const useRoutes = () =>
  useQuery({ queryKey: ["routes"], queryFn: getRoutes });

export const useStopsByRouteId = (routeId: string, direction: number) => {
  return useQuery({
    // queryKey: ["route-stops", routeId, direction],
    queryKey: ["route-stops", routeId, direction],
    queryFn: () => getStopsByRouteId(routeId, direction),
  });
};

/** routeId → quantidade de estações. Usa o mesmo cache da tela da linha. */
export const useStopCounts = (routeIds: string[]) =>
  useQueries({
    queries: routeIds.map((routeId) => ({
      queryKey: ["route-stops", routeId, 0],
      queryFn: () => getStopsByRouteId(routeId, 0),
      staleTime: Infinity, // feed estático
    })),
    combine: (results) =>
      Object.fromEntries(
        results.flatMap((r, i) =>
          r.data ? [[routeIds[i], r.data.stops.length as number]] : [],
        ),
      ) as Record<string, number>,
  });

export const useTravelTime = (
  routeId: string,
  from: string | null,
  to: string | null,
  direction: number,
) =>
  useQuery({
    queryKey: ["travel-time", routeId, from, to, direction],
    queryFn: () => getTravelTime(routeId, from!, to!, direction),
    enabled: !!from && !!to,
    staleTime: Infinity, // feed estático: o tempo previsto não muda durante a sessão
    retry: false,
  });
