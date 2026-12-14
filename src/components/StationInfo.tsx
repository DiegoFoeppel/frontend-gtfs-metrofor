import { ChevronDown, Clock, TramFrontIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PanelHeader } from "./PanelHeader";
import { useStopsTimetables } from "@/hooks/stops";
import { useDelayedLoading } from "@/hooks/useDelayedLoading";
import type { Stop, StopTimetables, Timetable } from "@/types";
import { useNowMinutes } from "@/hooks/useNow";
import { formatEta, nextTrain, toMinutes } from "@/lib/time";
import { DEFAULT_SUNDAY, getCity, noticeApplies, routeNotices } from "@/config/cities";
import { cityOfStop } from "@/lib/geo";
import { NoticeBox } from "./Notice";
import { useServiceDate } from "@/hooks/useServiceDate";
import { DateSelector } from "./DateSelector";
import { cn } from "cn";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./ui/collapsible";
import { FullScreenLoader } from "./Loading";

type Props = { stop: Stop; clearStop: () => void };

export const StopContent = ({ stop, clearStop }: Props) => {
  const service = useServiceDate();
  const query = useStopsTimetables(stop.stopId, undefined, undefined, service.date);
  const { isLoading, isError, error, refetch } = query;
  const data = query.data as StopTimetables | undefined;
  const showLoader = useDelayedLoading(isLoading, 200);
  const now = useNowMinutes();
  const timetables = data?.timetables ?? [];

  const city = cityOfStop(stop);
  const sunday = getCity(city).sunday ?? DEFAULT_SUNDAY;
  const sundayExtra = getCity(city).sunday?.extra;
  const notices = routeNotices(city, timetables.map((t) => t.routeId), service.date);

  const header = (
    <PanelHeader
      title={stop.stopName}
      subtitle='Horários da estação'
      onBack={clearStop}
    />
  );

  let body;
  if (isError) {
    body = (
      <div
        role='alert'
        className='space-y-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm'
      >
        <p className='font-medium text-destructive'>
          Não foi possível carregar os horários.
        </p>
        <p className='text-sm text-muted-foreground'>
          {error instanceof Error ? error.message : "Erro inesperado"}
        </p>
        <Button size='sm' variant='outline' onClick={() => refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  } else if (!service.hasService) {
    body = (
      <p className='py-6 text-center text-sm text-muted-foreground'>
        {sunday.long}
        {sundayExtra && noticeApplies(sundayExtra, service.date) && ` ${sundayExtra.text}`}
      </p>
    );
  } else if (isLoading) {
    // < 200ms: não mostra nada para evitar flash do spinner
    body = showLoader ? <FullScreenLoader /> : null;
  } else if (timetables.length === 0) {
    body = (
      <p className='py-6 text-center text-sm text-muted-foreground'>
        Nenhum horário previsto para esta estação{" "}
        {service.isToday ? "hoje" : "neste dia"}.
      </p>
    );
  } else {
    body = (
      <div className='min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain scrollbar-none'>
        {timetables.map((group: Timetable) => {
          // Em outro dia "agora" não se aplica: mostra a primeira partida e não esmaece nada.
          const first = group.horarios[0];
          const next = service.isToday
            ? nextTrain(group.horarios, now)
            : first
              ? { time: first, inMinutes: 0 }
              : null;
          return (
            <section
              key={`${group.routeId}-${group.directionId}`}
              className='mb-7'
            >
              <h3 className='flex items-center gap-2 text-base font-semibold'>
                <TramFrontIcon className='size-5 text-muted-foreground' />
                Sentido {group.sentido}
              </h3>
              <p className='mt-2 flex items-center gap-2 text-sm'>
                <Clock className='size-4 text-muted-foreground' />
                {next ? (
                  <>
                    <span className='font-medium tabular-nums'>
                      {next.time.slice(0, 5)}
                    </span>
                    <span className='text-muted-foreground'>
                      {service.isToday
                        ? `· ${formatEta(next.inMinutes)}`
                        : "· primeira partida"}
                    </span>
                  </>
                ) : (
                  <span className='text-muted-foreground'>
                    Sem mais partidas hoje
                  </span>
                )}
              </p>

              <Collapsible defaultOpen className='mt-4'>
                <CollapsibleTrigger className='group flex w-full cursor-pointer items-center justify-between rounded-md px-1 py-1.5 text-sm text-muted-foreground hover:bg-muted'>
                  Grade do dia
                  <ChevronDown className='size-4 transition-transform group-data-panel-open:rotate-180' />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className='grid grid-cols-4 gap-2 pt-3 text-center'>
                    {group.horarios.map((hora) => (
                      <p
                        key={hora}
                        className={cn(
                          'rounded-md border p-1.5 text-base tabular-nums md:text-sm',
                          service.isToday &&
                            toMinutes(hora) < now &&
                            'text-muted-foreground opacity-50',
                          hora === next?.time &&
                            'border-primary font-semibold',
                        )}
                      >
                        {hora.slice(0, 5)}
                      </p>
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </section>
          );
        })}
      </div>
    );
  }

  return (
    <div className='flex min-h-0 flex-1 flex-col gap-4'>
      {header}
      <DateSelector
        date={service.date}
        onChange={service.setDate}
      />
      {notices.map((text) => (
        <NoticeBox key={text}>{text}</NoticeBox>
      ))}
      {body}
    </div>
  );
};

export default StopContent;
