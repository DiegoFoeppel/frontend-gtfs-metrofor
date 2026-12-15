import { useState } from "react";
import { Info } from "lucide-react";
import { Button } from "./ui/button";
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
import { FullScreenLoader } from "./Loading";
import { PanelHeader } from "./PanelHeader";
import type { ItdpCityId } from "@/config/itdpCities";
import type { ItdpView } from "@/hooks/useItdpView";
import {
  MODES,
  STATUS_LABELS,
  stationGroups,
  stationsOfLine,
  type ItdpStation,
  type ItdpStatus,
} from "@/static/itdp";

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const Dot = ({ color }: { color: string }) => (
  <span aria-hidden className='size-3 shrink-0 rounded-full' style={{ backgroundColor: color }} />
);

const Badge = ({ status }: { status: ItdpStatus }) => (
  <span className='shrink-0 rounded-md border px-1.5 text-xs text-muted-foreground'>
    {STATUS_LABELS[status]}
  </span>
);

function yearText({ status, year }: ItdpStation) {
  if (!year) return null;
  if (status === "operating") return `Inaugurada em ${year}`;
  if (status === "construction" || status === "planned") return `Previsão: ${year}`;
  return null;
}

const NoTimetables = () => (
  <p className='flex shrink-0 gap-2 rounded-lg border bg-muted/50 p-3 text-sm'>
    <Info className='mt-0.5 size-4 shrink-0 text-muted-foreground' aria-hidden />
    <span>Ainda não temos os horários desta cidade: só as linhas e estações.</span>
  </p>
);

type Props = { cityId: ItdpCityId; view: ItdpView; onCityChange: (city: AnyCity) => void };

/** Painel das cidades sem GTFS: lista, linha escolhida ou estação escolhida. */
export function ItdpPanel({ cityId, view, onCityChange }: Props) {
  const [query, setQuery] = useState("");
  const { city, station, line } = view;

  if (station) {
    return (
      <>
        <PanelHeader
          title={station.name}
          subtitle={station.line === "NA" ? MODES[station.mode].label : station.line}
          color={MODES[station.mode].color}
          onBack={view.clear}
        />
        <dl className='space-y-2 text-sm'>
          {[
            ["Transporte", MODES[station.mode].label],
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
        <NoTimetables />
      </>
    );
  }

  if (line) {
    const ofLine = stationsOfLine(line, view.stations);
    return (
      <>
        <PanelHeader
          title={line.name}
          subtitle={`${MODES[line.mode].label} · ${line.statuses.map((s) => STATUS_LABELS[s]).join(", ")}`}
          color={MODES[line.mode].color}
          onBack={view.clear}
        />
        <NoTimetables />
        {ofLine.length > 0 && (
          <div className='flex min-h-0 flex-1 flex-col gap-1'>
            <h3 className='text-sm font-medium text-muted-foreground'>
              Estações (em ordem alfabética)
            </h3>
            <ul className='min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain scrollbar-none'>
              {ofLine.map((s, i) => (
                <li key={i}>
                  <button
                    type='button'
                    className='flex w-full cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-left text-sm hover:bg-muted md:py-1.5'
                    onClick={() => view.selectStation(s)}
                  >
                    <span className='min-w-0 flex-1'>{s.name}</span>
                    {s.status !== "operating" && <Badge status={s.status} />}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </>
    );
  }

  const q = normalize(query.trim());
  const matches = (name: string) => normalize(name).includes(q);
  const lines = view.lines.filter((l) => matches(l.name));
  const groups = stationGroups(view.stations)
    .map((g) => ({ ...g, stations: matches(g.name) ? g.stations : g.stations.filter((s) => matches(s.name)) }))
    .filter((g) => g.stations.length);
  const hasMore =
    !!city && [...city.lines, ...city.stations].some((i) => i.status !== "operating");

  return (
    <>
      <CitySelect value={cityId} onChange={onCityChange} />
      <NoTimetables />

      {view.isError ? (
        <div role='alert' className='flex-1 space-y-2 text-sm'>
          <p className='text-destructive'>Não foi possível carregar as linhas.</p>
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
              <input
                type='checkbox'
                className='size-4 accent-primary'
                checked={view.showAll}
                onChange={(e) => view.setShowAll(e.target.checked)}
              />
              Mostrar obras, projetos e desativadas
            </label>
          )}
          <Command shouldFilter={false} className='min-h-0 flex-1 bg-transparent p-0 [&_[data-slot=command-input-wrapper]]:p-0'>
            <CommandInput placeholder='Buscar linha ou estação...' value={query} onValueChange={setQuery} />
            <CommandList className='max-h-none flex-1 touch-pan-y overscroll-contain'>
              <CommandEmpty>Nada encontrado.</CommandEmpty>
              {lines.length > 0 && (
                <CommandGroup heading='Linhas'>
                  {lines.map((l) => (
                    <CommandItem
                      key={l.key}
                      value={`line-${l.key}`}
                      className='cursor-pointer gap-3 py-2.5 pr-1 [&>svg]:hidden'
                      onSelect={() => view.selectLine(l.key)}
                    >
                      <Dot color={MODES[l.mode].color} />
                      <span className='min-w-0 flex-1'>{l.name}</span>
                      {!l.statuses.includes("operating") && <Badge status={l.statuses[0]} />}
                      <span className='shrink-0 text-sm text-muted-foreground'>
                        {MODES[l.mode].label}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {groups.map((g) => (
                <CommandGroup key={g.key} heading={`Estações · ${g.name} (${MODES[g.mode].label})`}>
                  {g.stations.map((s, i) => (
                    <CommandItem
                      key={i}
                      value={`station-${g.key}-${i}`}
                      className='cursor-pointer gap-3 py-2.5 pr-1 md:py-1.5 [&>svg]:hidden'
                      onSelect={() => {
                        view.selectStation(s);
                        setQuery("");
                      }}
                    >
                      <span className='min-w-0 flex-1'>{s.name}</span>
                      {s.status !== "operating" && <Badge status={s.status} />}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </>
      )}
      <AboutDialog />
    </>
  );
}
