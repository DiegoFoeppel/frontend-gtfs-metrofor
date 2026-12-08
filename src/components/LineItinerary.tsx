import { TramFrontIcon } from "lucide-react";
import { formatEta, toMinutes } from "@/lib/time";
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
  departuresError?: boolean;
  /** Minutos desde a meia-noite (Fortaleza). */
  now: number;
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
  departuresError = false,
  now,
  noService = false,
  isToday = true,
  trains = [],
}: Props) {
  const [next, ...later] = departures;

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
              <span className='flex items-center justify-between gap-2'>
                <span className={cn("text-base", terminal && "font-semibold")}>
                  {stop.stopName}
                </span>
                {active && (
                  <span
                    className='shrink-0 rounded border px-1.5 text-xs text-muted-foreground'
                    title='Código da estação'
                  >
                    <span className='sr-only'>Código </span>
                    {stop.stopCode}
                  </span>
                )}
              </span>

              {active && (
                <div className='mt-2 text-sm'>
                  {noService ? (
                    // Prioridade sobre as partidas: há horários na grade mesmo no domingo.
                    <span>Sem operação aos domingos</span>
                  ) : loadingDepartures ? (
                    <span>...</span>
                  ) : departuresError ? (
                    <span>Horários indisponíveis</span>
                  ) : next ? (
                    <>
                      <div className='rounded-md border border-primary px-3 py-2'>
                        <span className='block text-xs text-muted-foreground'>
                          {isToday ? "Próximo trem" : "Primeira partida"}
                        </span>
                        <span className='flex items-baseline justify-between gap-2'>
                          <span className='text-2xl font-semibold tabular-nums'>
                            {next}
                          </span>
                          {isToday && (
                            <span className='font-medium'>
                              {formatEta(toMinutes(next) - now)}
                            </span>
                          )}
                        </span>
                      </div>
                      {later.length > 0 && (
                        <>
                          <span className='mt-2 mb-1 block text-xs text-muted-foreground'>
                            Depois
                          </span>
                          <div className='grid grid-cols-4 gap-1.5 text-center'>
                            {later.map((h) => (
                              <span
                                key={h}
                                className='rounded-md bg-muted py-1 tabular-nums'
                              >
                                {h}
                              </span>
                            ))}
                          </div>
                        </>
                      )}
                    </>
                  ) : (
                    <span>
                      {isToday
                        ? "Sem mais partidas hoje"
                        : "Sem partidas neste dia"}
                    </span>
                  )}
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
