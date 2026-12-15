import { useMemo, useState, useSyncExternalStore } from "react";
import { Map } from "@/components/ui/map";
import { CITIES, getCity } from "@/config/cities";
import { isItdpCity } from "@/config/itdpCities";
import { cityOfStop, distanceToPath } from "@/lib/geo";
import { groupByPlace } from "@/lib/stations";
import { MODES } from "@/static/itdp";
import { type ItdpStation } from "@/static/itdp";
import { LineTooltip } from "./LineTooltip";
import { ITDP_LINE_LAYERS } from "@/static/itdp";
import { useStops } from "@/hooks/stops";
import { useCompleteRoutes } from "@/hooks/use-lines";
import { useCidadeParam } from "@/hooks/useCidadeParams";
import { useItdpView } from "@/hooks/useItdpView";
import { ItdpLines } from "./ItdpLines";
import { StationDots, type StationDot } from "./StationDots";
import type { AnyCity } from "./CitySelect";
import { useIsMobile } from "@/hooks/use-mobile";
import type { CameraPadding, CompleteRoute, Stop } from "@/types";
import AppSidebar from "./AppSidebar";
import { ThemeToggle } from "./theme-toggle";
import { MapCamera } from "./FlyTo";
import { FullScreenLoader } from "./Loading";
import { RouteExample } from "./Lines";
import { Button } from "./ui/button";

const SIDEBAR_WIDTH = 384; // md:w-96
const TRANSFER_COLOR = "#171717";
const NO_PADDING: CameraPadding = { top: 0, bottom: 0, left: 0, right: 0 };

const subscribeResize = (cb: () => void) => {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
};

/** Altura da janela atualizada ao girar o aparelho / mudar a barra do navegador. */
const useViewportHeight = () =>
  useSyncExternalStore(subscribeResize, () => window.innerHeight, () => 800);

export function MapExample() {
  const [selectedStop, setSelectedStop] = useState<Stop | null>(null);
  const [selectedLine, setSelectedLine] = useState<CompleteRoute | null>(null);
  const [isOpen, setIsOpen] = useState(true);
  const isMobile = useIsMobile();

  const { cidade, itdpCidade, center, zoom, setCidade } = useCidadeParam();
  const itdp = useItdpView(itdpCidade);

  const {
    data: stops = [],
    isLoading: isLoadingStops,
    error: stopsError,
  } = useStops();
  const { fullRoutes, isLoadingCompleteRoutes, errorRoutes } =
    useCompleteRoutes();

  const routes = (fullRoutes?.features ?? []) as unknown as CompleteRoute[];

  // Área do mapa coberta pelo painel, para a câmera centralizar no espaço livre.
  const viewportHeight = useViewportHeight();
  const padding = useMemo<CameraPadding>(() => {
    if (isMobile) {
      const h = isOpen ? viewportHeight * 0.5 : 132;
      return { ...NO_PADDING, bottom: Math.round(h) };
    }
    return isOpen ? { ...NO_PADDING, left: SIDEBAR_WIDTH } : NO_PADDING;
  }, [isOpen, isMobile, viewportHeight]);

  const stopCenter = useMemo<[number, number] | null>(
    () => (selectedStop ? [selectedStop.stopLon, selectedStop.stopLat] : null),
    [selectedStop],
  );
  const lineCoords = selectedLine?.geometry.coordinates ?? null;

  const dimmed = !!(selectedLine || itdp.line);
  const hoverLines = useMemo(
    () =>
      ((fullRoutes?.features ?? []) as unknown as CompleteRoute[]).map((r) => ({
        layerId: `route-layer-${r.properties.routeId}`,
        name: r.properties.name,
        color: r.properties.color,
      })),
    [fullRoutes],
  );

  // Trechos da linha selecionada (de qualquer cidade): as estações fora dela apagam.
  const itdpLineKey = itdp.line?.key;
  const selectedPath = useMemo<[number, number][][] | null>(() => {
    if (selectedLine) return [selectedLine.geometry.coordinates as [number, number][]];
    if (!itdpLineKey || !itdp.city) return null;
    return itdp.city.lines
      .filter((l) => `${l.mode}|${l.name}` === itdpLineKey)
      .map((l) => l.coordinates);
  }, [selectedLine, itdpLineKey, itdp.city]);

  // Estações das duas fontes, num formato só.
  const activeStopId = selectedStop?.stopId;
  const stationDots = useMemo<StationDot[]>(() => {
    const paths = ((fullRoutes?.features ?? []) as unknown as CompleteRoute[]).map((r) => ({
      color: r.properties.color,
      path: [r.geometry.coordinates as [number, number][]],
    }));
    const isFaded = (position: [number, number], active: boolean) =>
      !active && !!selectedPath && distanceToPath(position, selectedPath) > 200;

    const gtfs = stops.map((s: Stop): StationDot => {
      const position: [number, number] = [s.stopLon, s.stopLat];
      const active = s.stopId === activeStopId;
      // a parada fica sobre o traçado da linha dela
      const near = paths.map((p) => ({ color: p.color, meters: distanceToPath(position, p.path) }));
      near.sort((a, b) => a.meters - b.meters);
      const colors = new Set(near.filter((p) => p.meters <= 80).map((p) => p.color));
      const transfer = !!s.stopIds || colors.size > 1;

      return {
        id: `stop-${s.stopId}`,
        name: s.stopName,
        position,
        color: transfer ? TRANSFER_COLOR : (near[0]?.color ?? TRANSFER_COLOR),
        active,
        muted: false,
        faded: isFaded(position, active),
      };
    });

    const others = itdp.cities.flatMap((city) => {
      const visible = city.stations
        .map((station, index) => ({ station, index }))
        .filter(({ station }) => itdp.showAll || station.status === "operating");

      // a mesma estação vem uma vez por linha nos dados: um ponto só
      return groupByPlace(visible, ({ station }) => station).map((group): StationDot => {
        const [{ station, index }] = group;
        const active = group.some((g) => g.station === itdp.station);
        const transfer = new Set(group.map((g) => `${g.station.mode}|${g.station.line}`)).size > 1;

        return {
          id: `${city.id}:${index}`,
          name: station.name,
          position: station.position,
          color: transfer ? TRANSFER_COLOR : MODES[station.mode].color,
          active,
          muted: !active && group.every((g) => g.station.status !== "operating"),
          faded: isFaded(station.position, active),
        };
      });
    });

    return [...gtfs, ...others];
  }, [fullRoutes, stops, itdp.cities, itdp.showAll, itdp.station, activeStopId, selectedPath]);

  if (isLoadingStops || isLoadingCompleteRoutes) {
    return (
      <div className='h-dvh w-full'>
        <FullScreenLoader />
      </div>
    );
  }

  if (stopsError || errorRoutes) {
    return (
      <div className='flex h-dvh w-full flex-col items-center justify-center gap-2 p-6 text-center'>
        <p className='font-medium text-destructive'>
          Não foi possível carregar os dados.
        </p>
        <Button variant='outline' onClick={() => window.location.reload()}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  // Seleção pelo mapa ou pela lista sempre abre o painel (no mobile ele
  // pode estar fechado e o usuário não veria nada acontecer).
  // Pelo mapa dá para escolher algo de outra cidade: o seletor e o painel vão junto.
  const goTo = (city: AnyCity) => {
    if (city !== (itdpCidade ?? cidade)) setCidade(city);
    setIsOpen(true);
  };

  const selectStop = (stop: Stop) => {
    itdp.clear();
    setSelectedStop(stop);
    setSelectedLine(null);
    goTo(cityOfStop(stop));
  };

  const selectLine = (line: CompleteRoute) => {
    itdp.clear();
    setSelectedLine(line);
    setSelectedStop(null);
    goTo(CITIES.find((c) => c.cityId === line.properties.cityId)?.value ?? cidade);
  };

  const selectItdpLine = (cityId: string, key: string) => {
    if (!isItdpCity(cityId)) return;
    setSelectedStop(null);
    setSelectedLine(null);
    itdp.selectLine(key);
    goTo(cityId);
  };

  const selectItdpStation = (cityId: string, station: ItdpStation) => {
    if (!isItdpCity(cityId)) return;
    setSelectedStop(null);
    setSelectedLine(null);
    itdp.selectStation(station);
    goTo(cityId);
  };

  const selectDot = (id: string) => {
    const stop = stops.find((s: Stop) => `stop-${s.stopId}` === id);
    if (stop) return selectStop(stop);
    const [cityId, index] = id.split(":");
    const station = itdp.cities.find((c) => c.id === cityId)?.stations[Number(index)];
    if (station) selectItdpStation(cityId, station);
  };

  const changeCity = (city: AnyCity) => {
    itdp.clear();
    setSelectedLine(null);
    setSelectedStop(null);
    setCidade(city);
  };

  const cityView = getCity(cidade);

  return (
    <div className='relative h-dvh w-full overflow-hidden'>
      <Map center={[...center]} zoom={zoom}>
        {/* todas as cidades ficam no mapa; escolher uma só muda o foco */}
        {routes.length > 0 && (
          <RouteExample
            routes={routes}
            onSelectLine={selectLine}
            active={selectedLine?.properties.routeId}
            dimmed={dimmed}
          />
        )}
        <ItdpLines
          cities={itdp.cities}
          showAll={itdp.showAll}
          activeLine={itdpCidade && itdp.line ? { cityId: itdpCidade, key: itdp.line.key } : null}
          dimmed={dimmed}
          onSelectLine={selectItdpLine}
        />
        <StationDots stations={stationDots} onSelect={selectDot} />
        <LineTooltip lines={hoverLines} featureLayers={ITDP_LINE_LAYERS} />
        <MapCamera
          cityCenter={itdpCidade ? null : (cityView.center as unknown as [number, number])}
          cityZoom={cityView.zoom}
          stopCenter={itdpCidade ? (itdp.station?.position ?? null) : stopCenter}
          lineCoords={itdpCidade ? (itdp.station ? null : itdp.focus) : lineCoords}
          padding={padding}
        />
      </Map>

      <AppSidebar
        city={cidade}
        itdp={itdpCidade ? { cityId: itdpCidade, view: itdp } : null}
        onCityChange={changeCity}
        onSelectRoute={selectLine}
        onSelectStop={selectStop}
        stop={selectedStop}
        line={selectedLine}
        routes={routes}
        stops={stops}
        clearStop={() => setSelectedStop(null)}
        clearLine={() => setSelectedLine(null)}
        open={isOpen}
        onOpenChange={setIsOpen}
      />

      <div className='absolute top-[max(0.75rem,env(safe-area-inset-top))] right-3 z-[60]'>
        <ThemeToggle />
      </div>
    </div>
  );
}

export default MapExample;
