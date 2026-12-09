import { useMemo, useState } from "react";
import { LocateFixed } from "lucide-react";
import { Button } from "./ui/button";
import { useNearestStop } from "@/hooks/useNearestStop";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { selectCities } from "@/data";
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
  onCityChange: (city: City) => void;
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
  const { locate, isLocating, error: locationError } = useNearestStop(stops);
  const q = normalize(query.trim());

  const cityId = selectCities.find((c) => c.value === city)?.id;

  // Só mostra as linhas da cidade selecionada (antes eram listadas desabilitadas).
  const cityRoutes = useMemo(
    () => routes.filter((r) => Number(r.properties.cityId) === cityId),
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
      <div className='space-y-1.5'>
        <span
          id='city-label'
          className='block text-sm font-medium text-muted-foreground'
        >
          Escolher cidade
        </span>
        <Select
          items={selectCities}
          value={city}
          onValueChange={(v) => v && onCityChange(v as City)}
        >
          <SelectTrigger className='w-full' aria-labelledby='city-label'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Cidade</SelectLabel>
              {selectCities.map((item) => (
                <SelectItem key={item.id} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div className='space-y-1'>
        <Button
          variant='outline'
          className='w-full'
          disabled={isLocating}
          onClick={() => {
            locate(({ stop }) => onSelectStop(stop));
          }}
        >
          <LocateFixed />
          {isLocating ? 'Localizando...' : 'Estação perto de mim'}
        </Button>
        {locationError && (
          <p role='alert' className='text-sm text-destructive'>
            {locationError}
          </p>
        )}
      </div>

      <Command shouldFilter={false} className='min-h-0 flex-1 bg-transparent p-0 [&_[data-slot=command-input-wrapper]]:p-0'>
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
                <CommandItem
                  key={r.properties.routeId}
                  className='cursor-pointer py-3 pr-1 md:py-2 [&>svg]:hidden' /* [&>svg]:hidden tira o "check" invisível do CommandItem, que reservava 24 px à direita */
                  value={`line-${r.properties.routeId}`}
                  onSelect={() => onSelectRoute(r)}
                >
                  <div className='flex w-full min-w-0 flex-col gap-1'>
                    {/* bolinha, nome e tipo na mesma linha, centralizados na vertical */}
                    <div className='flex items-center gap-2'>
                      <span
                        className='size-2.5 shrink-0 translate-y-0.5 rounded-full' /* 2 px abaixo do centro da caixa = centro visual das letras */
                        style={{ background: r.properties.color }}
                      />
                      <span className='min-w-0 flex-1 text-base leading-tight font-medium'>
                        {r.properties.name}
                      </span>
                      <LineTypeBadge
                        line={r}
                        className='shrink-0 text-sm text-muted-foreground'
                      />
                    </div>
                    {/* direções e estações alinhadas ao texto do nome (largura da bolinha + espaço) */}
                    <div className='flex flex-col gap-0.5 pl-[1.125rem] text-sm text-muted-foreground'>
                      <LineDirections line={r} />
                      <LineStopCount line={r} />
                    </div>
                  </div>
                </CommandItem>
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
                  <span className='flex-1'>{s.stopName}</span>
                  <span className='text-sm text-muted-foreground'>
                    {s.stopCode}
                  </span>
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
