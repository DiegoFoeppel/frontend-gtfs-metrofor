import { useEffect, useState } from "react";
import type { MapMouseEvent } from "maplibre-gl";
import { MapPopup, useMap } from "@/components/ui/map";

/** Folga em px ao redor do cursor: pega linhas que correm juntas no mesmo trecho. */
const TOLERANCE = 4;

type Hover = { lng: number; lat: number; layerIds: string[] };

export type HoverLine = { layerId: string; name: string; color: string };

/**
 * Nome das linhas sob o cursor, como o tooltip das estações. Um só para o mapa inteiro,
 * porque há trechos com mais de uma linha. Não existe em telas de toque.
 * `layerId` é `route-layer-<id do MapRoute>`; `lines` precisa ser memorizado.
 */
export function LineTooltip({ lines }: { lines: HoverLine[] }) {
  const { map, isLoaded } = useMap();
  const [hover, setHover] = useState<Hover | null>(null);

  useEffect(() => {
    if (!map || !isLoaded || !window.matchMedia("(hover: hover)").matches) return;

    const hide = () => setHover(null);
    const show = (e: MapMouseEvent) => {
      // sobre o marcador de uma estação, quem aparece é o tooltip dela
      if (e.originalEvent.target !== map.getCanvas()) return hide();

      const layers = lines.map((l) => l.layerId).filter((id) => map.getLayer(id));
      const { x, y } = e.point;
      const found = new Set(
        map
          .queryRenderedFeatures(
            [
              [x - TOLERANCE, y - TOLERANCE],
              [x + TOLERANCE, y + TOLERANCE],
            ],
            { layers },
          )
          .map((f) => f.layer.id),
      );
      setHover(found.size ? { ...e.lngLat, layerIds: [...found] } : null);
    };

    map.on("mousemove", show);
    map.on("mouseout", hide);
    return () => {
      map.off("mousemove", show);
      map.off("mouseout", hide);
    };
  }, [map, isLoaded, lines]);

  if (!hover) return null;

  // uma linha com vários trechos aparece uma vez só
  const names = new Map(
    lines
      .filter((l) => hover.layerIds.includes(l.layerId))
      .map((l) => [`${l.name}|${l.color}`, l]),
  );

  return (
    <MapPopup
      longitude={hover.lng}
      latitude={hover.lat}
      closeOnClick={false}
      className='pointer-events-none max-w-none border-0 bg-foreground px-2 py-1 text-xs text-background'
    >
      {[...names].map(([key, line]) => (
        <p key={key} className='flex items-center gap-1.5 whitespace-nowrap'>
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
