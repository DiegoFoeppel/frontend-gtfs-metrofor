import { useQueries, useQuery } from "@tanstack/react-query";
import { mergeStops } from "@/lib/stations";
import { isStaticSource } from "@/static/source";
import { getStops, getStopTimetables } from "@/services/stopsService";

export const useStops = () =>
  useQuery({
    queryKey: ["stops"],
    queryFn: getStops,
    select: mergeStops,
    staleTime: isStaticSource() ? Infinity : undefined, // ver useRoutes
  });

/** Grade da estação. Com várias paradas (baldeação), as grades vêm juntas. */
export const useStopsTimetables = (
  stopId: string | string[] | null,
  directionId?: number,
  routeId?: string,
  date?: string,
) => {
  const ids = stopId === null ? [] : [stopId].flat();

  return useQueries({
    queries: ids.map((id) => ({
      queryKey: ["stops-timetable", id, directionId, routeId, date],
      queryFn: () => getStopTimetables(id, directionId, routeId, date),
      // Sem keepPreviousData: ele exibia os horários da parada anterior (como se
      // fossem da nova) até a primeira busca terminar.
      // Dados de GTFS estático não mudam a cada segundo: evita refetch desnecessário
      staleTime: 1000 * 60 * 5, // 5 minutos
    })),
    combine: (results) => ({
      data:
        results.length && results.every((r) => r.data)
          ? { ...results[0].data!, timetables: results.flatMap((r) => r.data!.timetables) }
          : undefined,
      isLoading: results.some((r) => r.isLoading),
      isError: results.some((r) => r.isError),
      error: results.find((r) => r.error)?.error ?? null,
      refetch: () => results.forEach((r) => r.refetch()),
    }),
  });
};
