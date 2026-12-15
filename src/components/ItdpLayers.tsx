import { useMemo } from "react";
import { cn } from "cn";
import { MapMarker, MapRoute, MarkerContent, MarkerTooltip } from "@/components/ui/map";
import { LineTooltip } from "./LineTooltip";
import type { ItdpView } from "@/hooks/useItdpView";
import { MODES } from "@/static/itdp";

/** Linhas e estações de uma cidade sem GTFS. O que não opera aparece tracejado e apagado. */
export function ItdpLayers({ view }: { view: ItdpView }) {
  const { lines, stations, line: selected, station: selectedStation } = view;

  const segments = useMemo(
    () =>
      lines.flatMap((line) =>
        line.segments.map((segment, i) => ({ id: `itdp-${line.key}-${i}`, line, segment })),
      ),
    [lines],
  );
  const hoverLines = useMemo(
    () =>
      segments.map(({ id, line }) => ({
        layerId: `route-layer-${id}`,
        name: line.name,
        color: MODES[line.mode].color,
      })),
    [segments],
  );

  return (
    <>
      {segments.map(({ id, line, segment }) => {
        const operating = segment.status === "operating";
        return (
          <MapRoute
            key={id}
            id={id}
            coordinates={segment.coordinates}
            color={MODES[line.mode].color}
            width={5}
            opacity={selected ? 0.3 : operating ? 1 : 0.6}
            dashArray={operating ? undefined : [2, 2]}
            active={line.key === selected?.key}
            activeOpacity={1}
            onClick={() => view.selectLine(line.key)}
          />
        );
      })}

      <LineTooltip lines={hoverLines} />

      {stations.map((station, i) => {
        const active = station === selectedStation;
        return (
          <MapMarker
            key={`${view.city?.id}-${view.showAll}-${i}`}
            longitude={station.position[0]}
            latitude={station.position[1]}
            onClick={(e) => {
              e.stopPropagation();
              view.selectStation(station);
            }}
          >
            <MarkerContent>
              <div
                className={cn(
                  "rounded-full border-2 bg-background shadow",
                  active ? "size-5 border-4" : "size-3",
                  station.status !== "operating" && "opacity-60",
                )}
                style={{ borderColor: MODES[station.mode].color }}
              />
            </MarkerContent>
            <MarkerTooltip>
              <span>Estação {station.name}</span>
            </MarkerTooltip>
          </MapMarker>
        );
      })}
    </>
  );
}
