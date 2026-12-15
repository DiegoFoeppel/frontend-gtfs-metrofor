import { useEffect, useState } from "react";
import type { MapMouseEvent } from "maplibre-gl";
import { MapPopup, useMap } from "@/components/ui/map";
import { stationAt } from "@/lib/stationLayer";

/** Folga em px ao redor do cursor: pega linhas que correm juntas no mesmo trecho. */
const TOLERANCE = 4;

type Hover = { lng: number; lat: number; station?: string; lines: { name: string; color: string }[] };

export type HoverLine = { layerId: string; name: string; color: string };

/**
 * Nome da estação ou das linhas sob o cursor. Um só para o mapa inteiro,
 * porque há trechos com mais de uma linha. Não existe em telas de toque.
 * `lines` são as camadas de uma linha só (`route-layer-<id do MapRoute>`) e `featureLayers` as que
 * têm várias, com `name` e `color` em cada feição. Os dois precisam ser memorizados.
 */
export function LineTooltip({ lines, featureLayers }: { lines: HoverLine[]; featureLayers: string[] }) {
  const { map, isLoaded } = useMap();
  const [hover, setHover] = useState<Hover | null>(null);

  useEffect(() => {
    if (!map || !isLoaded || !window.matchMedia("(hover: hover)").matches) return;

    const hide = () => setHover(null);
    const show = (e: MapMouseEvent) => {
      if (e.originalEvent.target !== map.getCanvas()) return hide();

      // sobre uma estação, o nome dela vale mais que o das linhas
      const station = stationAt(map, e.point);
      if (station) {
        const [lng, lat] = station.position;
        return setHover({ lng, lat, station: station.name, lines: [] });
      }

      const byLayer = new Map(lines.map((l) => [l.layerId, l]));
      const layers = [...byLayer.keys(), ...featureLayers].filter((id) => map.getLayer(id));
      const { x, y } = e.point;
      // uma linha com vários trechos aparece uma vez só
      const found = new Map(
        map
          .queryRenderedFeatures(
            [
              [x - TOLERANCE, y - TOLERANCE],
              [x + TOLERANCE, y + TOLERANCE],
            ],
            { layers },
          )
          .map((f) => byLayer.get(f.layer.id) ?? (f.properties as { name: string; color: string }))
          .map(({ name, color }) => [`${name}|${color}`, { name, color }]),
      );
      setHover(found.size ? { ...e.lngLat, lines: [...found.values()] } : null);
    };

    map.on("mousemove", show);
    map.on("mouseout", hide);
    return () => {
      map.off("mousemove", show);
      map.off("mouseout", hide);
    };
  }, [map, isLoaded, lines, featureLayers]);

  if (!hover) return null;

  return (
    <MapPopup
      longitude={hover.lng}
      latitude={hover.lat}
      closeOnClick={false}
      className='pointer-events-none max-w-none border-0 bg-foreground px-2 py-1 text-xs text-background'
    >
      {hover.station && <p className='whitespace-nowrap'>Estação {hover.station}</p>}
      {hover.lines.map((line) => (
        <p key={`${line.name}|${line.color}`} className='flex items-center gap-1.5 whitespace-nowrap'>
          <span
            aria-hidden
            className='size-2 shrink-0 rounded-full'
            style={{ backgroundColor: line.color }}
          />
          {line.name}
        </p>
      ))}
    </MapPopup>
  );
}
