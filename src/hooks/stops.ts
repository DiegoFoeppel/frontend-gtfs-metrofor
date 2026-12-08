import { useQueries, useQuery } from "@tanstack/react-query";
import { getStops, getStopTimetables } from "@/services/stopsService";
import { pickHorarios } from "@/lib/trains";
import type { Stop, StopTimetables } from "@/types";

export const useStops = () =>
  useQuery({ queryKey: ["stops"], queryFn: getStops });

export const useStopsTimetables = (
  stopId: string | null,
  directionId?: number,
  routeId?: string,
) => {
  return useQuery({
    queryKey: ["stops-timetable", stopId, directionId, routeId],
    queryFn: () => getStopTimetables(stopId!, directionId, routeId),
    enabled: !!stopId,
    // Sem keepPreviousData: ele exibia os horários da parada anterior (como se
    // fossem da nova) até a primeira busca terminar.
    // Dados de GTFS estático não mudam a cada segundo: evita refetch desnecessário
    staleTime: 1000 * 60 * 5, // 5 minutos
  });
};

/**
 * Grade de cada parada da linha num sentido, na ordem do itinerário.
 * `null` enquanto alguma parada não carregou (estimativa parcial enganaria).
 */
export const useLineTimetables = (
  stops: Stop[],
  directionId: number,
  sentido: string | undefined,
  enabled: boolean,
) =>
  useQueries({
    queries: stops.map((stop) => ({
      // Mesma chave de useStopsTimetables(stopId): compartilha o cache.
      queryKey: ["stops-timetable", stop.stopId, undefined],
      queryFn: () => getStopTimetables(stop.stopId),
      enabled,
      staleTime: 1000 * 60 * 5,
    })),
    combine: (results) =>
      enabled && results.every((r) => r.data)
        ? results.map((r) =>
            pickHorarios(
              (r.data as StopTimetables).timetables ?? [],
              directionId,
              sentido,
            ),
          )
        : null,
  });
