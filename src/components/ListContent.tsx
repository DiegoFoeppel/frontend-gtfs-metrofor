import { useMemo, useState } from "react";
import { LineListItem } from "./LineListItem";
import { LocateButton } from "./LocateButton";
import { CitySelect, type AnyCity } from "./CitySelect";
import { getCity } from "@/config/cities";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./ui/command";
import { LineDirections, LineStopCount, LineTypeBadge } from "./LineSummary";
import AboutDialog from "./AboutDialog";
import type { City, CompleteRoute, Stop } from "@/types";

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

type Props = {
  city: City;
  routes: CompleteRoute[];
  stops: Stop[];
  onSelectRoute: (line: CompleteRoute) => void;
  onSelectStop: (stop: Stop) => void;
  onCityChange: (city: AnyCity) => void;
};

const ListContent = ({
  city,
  routes,
  stops,
  onSelectRoute,
  onSelectStop,
  onCityChange,
}: Props) => {
  const [query, setQuery] = useState("");
  const q = normalize(query.trim());

  const { cityId } = getCity(city);

  // Só mostra as linhas da cidade selecionada (antes eram listadas desabilitadas).
  const cityRoutes = useMemo(
    () => routes.filter((r) => r.properties.cityId === cityId),
    [routes, cityId],
  );

  const filteredRoutes = useMemo(
    () =>
      q
        ? cityRoutes.filter((r) => normalize(r.properties.name).includes(q))
        : cityRoutes,
    [cityRoutes, q],
  );

  const filteredStops = useMemo(() => {
    if (!q) return [];
    return stops
      .filter(
        (s) =>
          normalize(s.stopName).includes(q) ||
          s.stopCode.toLowerCase().includes(q),
      )
      .slice(0, 20);
  }, [stops, q]);

  return (
    <>
      <CitySelect value={city} onChange={onCityChange} />

      <LocateButton stops={stops} onFound={onSelectStop} />

      <Command shouldFilter={false} className='min-h-0 flex-1 bg-transparent p-0 [&_[data-slot=command-input-wrapper]]:p-0 [&:not(:focus-within)_[cmdk-item]:not(:hover)]:bg-transparent'>
        <CommandInput
          placeholder='Buscar linha ou estação...'
          value={query}
          onValueChange={setQuery}
        />
        <CommandList className='max-h-none flex-1 touch-pan-y overscroll-contain'>
          <CommandEmpty>Nada encontrado.</CommandEmpty>

          {filteredRoutes.length > 0 && (
            <CommandGroup heading='Linhas'>
              {filteredRoutes.map((r) => (
                <LineListItem
                  key={r.properties.routeId}
                  value={`line-${r.properties.routeId}`}
                  color={r.properties.color}
                  name={r.properties.name}
                  onSelect={() => onSelectRoute(r)}
                  tags={<LineTypeBadge line={r} className='shrink-0 text-sm text-muted-foreground' />}
                  details={
                    <>
                      <LineDirections line={r} />
                      <LineStopCount line={r} />
                    </>
                  }
                />
              ))}
            </CommandGroup>
          )}

          {filteredStops.length > 0 && (
            <CommandGroup heading='Estações'>
              {filteredStops.map((s) => (
                <CommandItem
                  key={s.stopId}
                  className='cursor-pointer py-2.5 pr-1 md:py-1.5 [&>svg]:hidden'
                  value={`stop-${s.stopId}`}
                  onSelect={() => {
                    onSelectStop(s);
                    setQuery("");
                  }}
                >
                  <span>{s.stopName}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>

      <AboutDialog />
    </>
  );
};

export default ListContent;
