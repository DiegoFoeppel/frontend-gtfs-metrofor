import { useState } from "react";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./ui/command";
import AboutDialog from "./AboutDialog";
import { CitySelect, type AnyCity } from "./CitySelect";
import { LineListItem } from "./LineListItem";
import { LineDot, StopCount, Tag } from "./LineSummary";
import { FullScreenLoader } from "./Loading";
import { LocateButton } from "./LocateButton";
import { NoTimetablesHint } from "./NoTimetablesHint";
import { PanelHeader } from "./PanelHeader";
import type { ItdpCityId } from "@/config/itdpCities";
import { groupByPlace, samePlace } from "@/lib/stations";
import type { ItdpView } from "@/hooks/useItdpView";
import {
  MODES,
  STATUS_LABELS,
  stationsOfLine,
  type ItdpStation,
  type ItdpStatus,
} from "@/static/itdp";

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const TAG = "shrink-0 text-sm text-muted-foreground";

const StatusTag = ({ status }: { status: ItdpStatus }) => (
  <Tag className={TAG}>{STATUS_LABELS[status]}</Tag>
);

function yearText({ status, year }: ItdpStation) {
  if (!year) return null;
  if (status === "operating") return `Inaugurada em ${year}`;
  if (status === "construction" || status === "planned") return `Previsão: ${year}`;
  return null;
}

type Props = { cityId: ItdpCityId; view: ItdpView; onCityChange: (city: AnyCity) => void };

/** Painel das cidades sem GTFS: lista, linha escolhida ou estação escolhida. */
export function ItdpPanel({ cityId, view, onCityChange }: Props) {
  const [query, setQuery] = useState("");
  const { city, station, line } = view;

  if (station) {
    // baldeação: os dados trazem a estação uma vez por linha
    const here = view.stations.filter((s) => s === station || samePlace(s, station));
    const modes = [...new Set(here.map((s) => MODES[s.mode].label))];

    return (
      <>
        <PanelHeader
          title={station.name}
          subtitle={
            <span className='flex flex-wrap items-center gap-x-3'>
              {here.map((s, i) => (
                <span key={i}>
                  <LineDot color={MODES[s.mode].color} />
                  {s.line === "NA" ? MODES[s.mode].label : s.line}
                </span>
              ))}
              <NoTimetablesHint />
            </span>
          }
          onBack={view.clear}
        />
        <dl className='space-y-2 text-sm'>
          {[
            ["Transporte", modes.join(", ")],
            ["Situação", STATUS_LABELS[station.status]],
            ["Tipo", station.terminal ? "Terminal" : "Estação"],
          ].map(([term, value]) => (
            <div key={term} className='flex justify-between gap-4 border-b pb-2'>
              <dt className='text-muted-foreground'>{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {yearText(station) && <p className='text-sm text-muted-foreground'>{yearText(station)}</p>}
      </>
    );
  }

  if (line) {
    const ofLine = stationsOfLine(line, view.stations);
    const color = MODES[line.mode].color;
    return (
      <div className='flex min-h-0 flex-1 flex-col gap-3'>
        <PanelHeader
          title={line.name}
          subtitle={
            <span className='flex flex-wrap items-center gap-2'>
              <Tag>{MODES[line.mode].label}</Tag>
              {line.statuses
                .filter((s) => s !== "operating")
                .map((s) => (
                  <Tag key={s}>{STATUS_LABELS[s]}</Tag>
                ))}
              <StopCount count={ofLine.length} />
              <NoTimetablesHint />
            </span>
          }
          color={color}
          onBack={view.clear}
          backLabel='Voltar para a lista'
        />
        <p className='text-sm text-muted-foreground'>Estações em ordem alfabética</p>
        {/* linhas como as do itinerário, sem o traço que as liga: a ordem do trajeto é desconhecida */}
        <ul className='min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain scrollbar-none'>
          {ofLine.map((s, i) => (
            <li key={i} className='relative'>
              <span
                aria-hidden
                className='absolute top-5 left-1 size-3.5 -translate-y-1/2 rounded-full border-2 bg-background'
                style={{ borderColor: color }}
              />
              <button
                type='button'
                className='flex w-full cursor-pointer items-center justify-between gap-2 rounded-md py-2.5 pr-2 pl-8 text-left text-base hover:bg-muted'
                onClick={() => view.selectStation(s)}
              >
                <span className={s.terminal ? "font-semibold" : undefined}>{s.name}</span>
                {s.status !== "operating" && <StatusTag status={s.status} />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const q = normalize(query.trim());
  const matches = (name: string) => normalize(name).includes(q);
  const lines = view.lines.filter((l) => matches(l.name));
  // como nas cidades com horários: estações só aparecem na busca
  const stations = q
    ? groupByPlace(view.stations.filter((s) => matches(s.name)), (s) => s)
        .map((group) => group[0])
        .slice(0, 20)
    : [];
  const hasMore =
    !!city && [...city.lines, ...city.stations].some((i) => i.status !== "operating");

  const nearby = view.stations.map((s, i) => ({
    stopId: String(i),
    stopCode: "",
    stopName: s.name,
    stopLon: s.position[0],
    stopLat: s.position[1],
  }));

  return (
    <>
      <CitySelect value={cityId} onChange={onCityChange} hint={<NoTimetablesHint />} />
      <LocateButton
        stops={nearby}
        onFound={(stop) => view.selectStation(view.stations[Number(stop.stopId)])}
      />

      {view.isError ? (
        <div
          role='alert'
          className='space-y-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm'
        >
          <p className='font-medium text-destructive'>Não foi possível carregar as linhas.</p>
          <Button size='sm' variant='outline' onClick={view.retry}>
            Tentar novamente
          </Button>
        </div>
      ) : !city ? (
        <div className='flex-1'>
          <FullScreenLoader />
        </div>
      ) : (
        <>
          {hasMore && (
            <label className='flex cursor-pointer items-center gap-2 text-sm'>
              <Checkbox checked={view.showAll} onCheckedChange={view.setShowAll} />
              Mostrar obras, projetos e desativadas
            </label>
          )}
          <Command shouldFilter={false} className='min-h-0 flex-1 bg-transparent p-0 [&_[data-slot=command-input-wrapper]]:p-0 [&:not(:focus-within)_[cmdk-item]:not(:hover)]:bg-transparent'>
            <CommandInput placeholder='Buscar linha ou estação...' value={query} onValueChange={setQuery} />
            <CommandList className='max-h-none flex-1 touch-pan-y overscroll-contain'>
              <CommandEmpty>Nada encontrado.</CommandEmpty>
              {lines.length > 0 && (
                <CommandGroup heading='Linhas'>
                  {lines.map((l) => (
                    <LineListItem
                      key={l.key}
                      value={`line-${l.key}`}
                      color={MODES[l.mode].color}
                      name={l.name}
                      onSelect={() => view.selectLine(l.key)}
                      tags={
                        <>
                          {!l.statuses.includes("operating") && <StatusTag status={l.statuses[0]} />}
                          <Tag className={TAG}>{MODES[l.mode].label}</Tag>
                        </>
                      }
                      details={<StopCount count={stationsOfLine(l, view.stations).length} />}
                    />
                  ))}
                </CommandGroup>
              )}
              {stations.length > 0 && (
                <CommandGroup heading='Estações'>
                  {stations.map((s, i) => (
                    <CommandItem
                      key={i}
                      value={`stop-${i}`}
                      className='cursor-pointer py-2.5 pr-1 md:py-1.5 [&>svg]:hidden'
                      onSelect={() => {
                        view.selectStation(s);
                        setQuery("");
                      }}
                    >
                      <span className='flex-1'>{s.name}</span>
                      <span className='text-sm text-muted-foreground'>
                        {s.line === "NA" ? "" : s.line}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </>
      )}
      <AboutDialog />
    </>
  );
}
