import { useEffect, useState } from "react";
import type { MapMouseEvent } from "maplibre-gl";
import { MapPopup, useMap } from "@/components/ui/map";
import type { CompleteRoute } from "@/types";

/** Folga em px ao redor do cursor: pega linhas que correm juntas no mesmo trecho. */
const TOLERANCE = 4;

type Hover = { lng: number; lat: number; routeIds: string[] };

/**
 * Nome das linhas sob o cursor, como o tooltip das estações. Um só para o mapa inteiro,
 * porque há trechos com mais de uma linha. Não existe em telas de toque.
 * Depende de cada `MapRoute` ter `id={routeId}`.
 */
export function LineTooltip({ routes }: { routes: CompleteRoute[] }) {
  const { map, isLoaded } = useMap();
  const [hover, setHover] = useState<Hover | null>(null);

  useEffect(() => {
    if (!map || !isLoaded || !window.matchMedia("(hover: hover)").matches) return;

    const hide = () => setHover(null);
    const show = (e: MapMouseEvent) => {
      // sobre o marcador de uma estação, quem aparece é o tooltip dela
      if (e.originalEvent.target !== map.getCanvas()) return hide();

      const layers = routes
        .map((r) => `route-layer-${r.properties.routeId}`)
        .filter((id) => map.getLayer(id));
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
      const routeIds = routes
        .map((r) => r.properties.routeId)
        .filter((id) => found.has(`route-layer-${id}`));
      setHover(routeIds.length ? { ...e.lngLat, routeIds } : null);
    };

    map.on("mousemove", show);
    map.on("mouseout", hide);
    return () => {
      map.off("mousemove", show);
      map.off("mouseout", hide);
    };
  }, [map, isLoaded, routes]);

  if (!hover) return null;

  return (
    <MapPopup
      longitude={hover.lng}
      latitude={hover.lat}
      closeOnClick={false}
      className='pointer-events-none max-w-none border-0 bg-foreground px-2 py-1 text-xs text-background'
    >
      {routes
        .filter((r) => hover.routeIds.includes(r.properties.routeId))
        .map((r) => (
          <p key={r.properties.routeId} className='flex items-center gap-1.5 whitespace-nowrap'>
            <span
              aria-hidden
              className='size-2 shrink-0 rounded-full'
              style={{ backgroundColor: r.properties.color }}
            />
            {r.properties.name}
          </p>
        ))}
    </MapPopup>
  );
}
