import { useState } from "react";
import { Button } from "./ui/button";
import { useRouteTrips, useStopsByRouteId } from "@/hooks/routes";
import { useStopsTimetables } from "@/hooks/stops";
import { SelectDemo } from "./SelectDirection";
import { LineItinerary } from "./LineItinerary";
import { TravelTime } from "./TravelTime";
import { FullScreenLoader } from "./Loading";
import { PanelHeader } from "./PanelHeader";
import { LineSummary } from "./LineSummary";
import { useNowMinutes } from "@/hooks/useNow";
import { estimateTrains } from "@/lib/trains";
import { toMinutes } from "@/lib/time";
import { useServiceDate } from "@/hooks/useServiceDate";
import { DateSelector } from "./DateSelector";
import type { LineInfoProps, LineStopsResponse, StopTimetables } from "@/types";

const LineInfo = ({ line, clearLine }: LineInfoProps) => {
  const [direction, setDirection] = useState(0);
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);

  const query = useStopsByRouteId(line.properties.routeId, direction);
  const { isLoading, isError, error, refetch } = query;
  const data = query.data as LineStopsResponse | undefined;

  const stops = data?.stops ?? [];
  const activeStopId = selectedStopId ?? stops[0]?.stopId ?? null;

  const service = useServiceDate();

  // Outro dia: primeiras partidas da grade daquele dia (mesma consulta da tela
  // da estação, sem directionId).
  const gridQuery = useStopsTimetables(
    service.isToday ? null : activeStopId,
    undefined,
    line.properties.routeId,
    service.date,
  );

  const now = useNowMinutes();
  const tripsQuery = useRouteTrips(
    line.properties.routeId,
    direction,
    service.date,
    service.isToday && service.hasService,
  );
  const trips = tripsQuery.data;
  const trains =
    trips && service.isToday && service.hasService
      ? estimateTrains(trips, now)
      : null;

  // Hoje: saem das viagens já carregadas, então avançam com o relógio.
  const departures = service.isToday
    ? [
        ...new Set(
          (trips ?? [])
            .flatMap((t) => t.stopTimes)
            .filter(
              (s) =>
                s.stopId === activeStopId && toMinutes(s.departure) >= now,
            )
            .map((s) => s.departure.slice(0, 5)),
        ),
      ]
        .sort()
        .slice(0, 5)
    : ((gridQuery.data as StopTimetables | undefined)?.timetables
        ?.find((g) => g.directionId === direction)
        ?.horarios.slice(0, 5)
        .map((h) => h.slice(0, 5)) ?? []);
  const departuresQuery = service.isToday ? tripsQuery : gridQuery;

  const handleDirectionChange = (value: string) => {
    setDirection(Number(value));
    setSelectedStopId(null); // volta para a primeira parada do novo sentido
  };

  const color = line.properties.color;

  const header = (
    <PanelHeader
      title={line.properties.name}
      subtitle={<LineSummary line={line} />}
      color={color}
      onBack={clearLine}
      backLabel='Voltar para a lista'
    />
  );

  if (isLoading) {
    return (
      <>
        {header}
        <FullScreenLoader />
      </>
    );
  }

  if (isError) {
    return (
      <>
        {header}
        <div
          role='alert'
          className='space-y-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm'
        >
          <p className='font-medium text-destructive'>
            Não foi possível carregar as estações.
          </p>
          <p className='text-sm text-muted-foreground'>
            {error instanceof Error ? error.message : "Erro inesperado"}
          </p>
          <Button size='sm' variant='outline' onClick={() => refetch()}>
            Tentar novamente
          </Button>
        </div>
      </>
    );
  }

  const directions = data?.directions ?? [];

  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      {header}

      <div className='my-3'>
        <DateSelector
          date={service.date}
          onChange={service.setDate}
        />
      </div>

      {directions.length > 0 && (
        <SelectDemo
          direction={direction}
          onValueChange={handleDirectionChange}
          directions={directions}
        />
      )}

      <TravelTime

        key={direction}

        routeId={line.properties.routeId}

        direction={direction}

        stops={stops}

        date={service.date}

      />


      {trains && (
        <p className='mb-1 text-sm text-muted-foreground'>
          {trains.length > 0
            ? "Posição dos trens estimada pelos horários, não é em tempo real."
            : "Nenhum trem em viagem neste sentido agora."}
        </p>
      )}

      <LineItinerary
        trains={trains ?? []}
        stops={stops}
        color={color}
        onStopClick={setSelectedStopId}
        departures={departures}
        activeStopId={activeStopId}
        loadingDepartures={departuresQuery.isLoading}
        departuresError={departuresQuery.isError}
        now={now}
        noService={!service.hasService}
        isToday={service.isToday}
      />
    </div>
  );
};

export default LineInfo;
