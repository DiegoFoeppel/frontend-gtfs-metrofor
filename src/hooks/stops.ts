import { useQuery } from "@tanstack/react-query";
import { getStops, getStopTimetables } from "@/services/stopsService";

export const useStops = () =>
  useQuery({ queryKey: ["stops"], queryFn: getStops });

export const useStopsTimetables = (
  stopId: string | null,
  directionId?: number,
) => {
  return useQuery({
    queryKey: ["stops-timetable", stopId, directionId],
    queryFn: () => getStopTimetables(stopId!, directionId),
    enabled: !!stopId,
    // Sem keepPreviousData: ele exibia os horários da parada anterior (como se
    // fossem da nova) até a primeira busca terminar.
    // Dados de GTFS estático não mudam a cada segundo: evita refetch desnecessário
    staleTime: 1000 * 60 * 5, // 5 minutos
  });
};
