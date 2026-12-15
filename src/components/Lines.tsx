import {
  MapMarker,
  MarkerContent,
  MarkerTooltip,
  MapRoute,
} from "@/components/ui/map";
import { useMemo } from "react";
import { TramPin } from "./TramPin";
import { LineTooltip } from "./LineTooltip";
import type { CompleteRoute, Stop } from "@/types";

type Props = {
  routes: CompleteRoute[];
  stops: Stop[];
  onSelectLine: (line: CompleteRoute) => void;
  onSelectStop: (stop: Stop) => void;
  active?: string;
  /** Estação selecionada: ganha destaque no mapa. */
  activeStopId?: string;
};

export function RouteExample({
  routes,
  stops,
  onSelectLine,
  onSelectStop,
  active,
  activeStopId,
}: Props) {
  const activeStop = stops.find((s) => s.stopId === activeStopId);
  const hoverLines = useMemo(
    () =>
      routes.map((r) => ({
        layerId: `route-layer-${r.properties.routeId}`,
        name: r.properties.name,
        color: r.properties.color,
      })),
    [routes],
  );

  return (
    <>
      {routes.map((line) => {
        const id = line.properties.routeId;

        return (
          <MapRoute
            key={id}
            id={id}
            onClick={() => onSelectLine(line)}
            coordinates={line.geometry.coordinates}
            color={line.properties.color}
            width={6}
            opacity={active ? 0.35 : 1}
            active={id === active}
            activeOpacity={1}
          />
        );
      })}

      <LineTooltip lines={hoverLines} />

      {stops
        .filter((s) => s.stopId !== activeStopId)
        .map((stop) => (
        <MapMarker
          key={stop.stopId}
          longitude={stop.stopLon}
          latitude={stop.stopLat}
          onClick={(e) => {
            e.stopPropagation();
            onSelectStop(stop);
          }}
        >
          <MarkerContent>
            <TramPin active={false} />
          </MarkerContent>
          <MarkerTooltip>
            <span>Estação {stop.stopName}</span>
          </MarkerTooltip>
        </MapMarker>
      ))}

      {/* Renderizado por último: marcadores do MapLibre se sobrepõem pela ordem de criação. */}
      {activeStop && (
        <MapMarker
          key={"active-" + activeStop.stopId}
          longitude={activeStop.stopLon}
          latitude={activeStop.stopLat}
          onClick={(e) => e.stopPropagation()}
        >
          <MarkerContent>
            <TramPin active />
          </MarkerContent>
          <MarkerTooltip>
            <span>Estação {activeStop.stopName}</span>
          </MarkerTooltip>
        </MapMarker>
      )}
    </>
  );
}
