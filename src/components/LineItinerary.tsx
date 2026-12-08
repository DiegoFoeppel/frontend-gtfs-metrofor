import { TramFrontIcon } from "lucide-react";
import type { TrainPosition } from "@/lib/trains";
import type { Stop } from "@/types";
import { cn } from "cn";

type Props = {
  stops: Stop[];
  color: string;
  onStopClick: (stopId: string) => void;
  departures: string[];
  activeStopId: string | null;
  loadingDepartures: boolean;
  noService?: boolean;
  isToday?: boolean;
  trains?: TrainPosition[];
};

export function LineItinerary({
  stops,
  color,
  onStopClick,
  departures,
  activeStopId,
  loadingDepartures,
  noService = false,
  isToday = true,
  trains = [],
}: Props) {
  return (
    <ol className='relative min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain scrollbar-none'>
      {stops.map((stop, i) => {
        const first = i === 0;
        const last = i === stops.length - 1;
        const terminal = first || last;
        const active = activeStopId === stop.stopId;

        // Trens parados aqui ou a caminho da próxima parada.
        const here = trains.filter((t) => t.stopId === stop.stopId);

        return (
          <li key={stop.stopId} className='relative'>
            <span
              aria-hidden
              className='absolute left-[11px] w-1 -translate-x-1/2'
              style={{
                top: first ? 20 : 0,
                bottom: last ? "calc(100% - 20px)" : 0,
                background: color,
              }}
            />
            <span
              aria-hidden
              className='absolute top-5 left-1 z-10 size-3.5 -translate-y-1/2 rounded-full border-2 bg-background'
              style={{
                borderColor: color,
                background: active ? color : undefined,
              }}
            />

            <button
              type='button'
              onClick={() => onStopClick(stop.stopId)}
              aria-current={active ? "true" : undefined}
              className='w-full cursor-pointer rounded-md py-2.5 pr-2 pl-8 text-left hover:bg-muted'
            >
              <span
                className={cn("block text-base", terminal && "font-semibold")}
              >
                {stop.stopName}
              </span>

              {active && (
                <div className='mt-1 text-sm'>
                  <span className='text-xs text-muted-foreground'>
                    Código {stop.stopCode}
                  </span>
                  <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                    <span className='text-muted-foreground'>
                      {isToday ? "Próximos:" : "Primeiros:"}
                    </span>
                    {noService ? (
                      // Prioridade sobre as partidas: a API devolve horários mesmo no domingo.
                      <span>Sem operação aos domingos</span>
                    ) : loadingDepartures ? (
                      <span>...</span>
                    ) : departures.length > 0 ? (
                      departures.map((h) => (
                        <span key={h} className='font-medium tabular-nums'>
                          {h}
                        </span>
                      ))
                    ) : (
                      <span>{isToday ? 'Sem mais partidas hoje' : 'Sem partidas neste dia'}</span>
                    )}
                  </div>
                </div>
              )}
            </button>

            {here.map((train) => (
              <p
                key={train.tripId}
                className='relative flex items-center py-1.5 pr-2 pl-8 text-sm'
              >
                <span
                  className='absolute left-[11px] z-10 flex size-5.5 -translate-x-1/2 items-center justify-center rounded-full bg-foreground text-background'
                  aria-hidden
                >
                  <TramFrontIcon className='size-3.5' />
                </span>
                {train.sinceMinutes === 0
                  ? `Trem em ${stop.stopName} agora`
                  : `Trem passou de ${stop.stopName} há ${train.sinceMinutes} min, indo para ${stops.find((s) => s.stopId === train.nextStopId)?.stopName} (chega em ${train.nextInMinutes} min)`}
              </p>
            ))}
          </li>
        );
      })}
    </ol>
  );
}
