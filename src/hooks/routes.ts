import { useQuery } from "@tanstack/react-query";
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
