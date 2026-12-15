import type { Map as MapLibre, Point } from "maplibre-gl";

export const STATION_LAYER = "station-dots";
/** Folga em px em volta do toque: o ponto é pequeno para o dedo. */
const TOLERANCE = 8;

/** A estação sob o ponto da tela (a mais próxima, se houver várias). */
export function stationAt(map: MapLibre, { x, y }: Point) {
  if (!map.getLayer(STATION_LAYER)) return undefined;

  const found = map.queryRenderedFeatures(
    [
      [x - TOLERANCE, y - TOLERANCE],
      [x + TOLERANCE, y + TOLERANCE],
    ],
    { layers: [STATION_LAYER] },
  );

  return found
    .map((f) => {
      const position = (f.geometry as GeoJSON.Point).coordinates as [number, number];
      const p = map.project(position);
      const { id, name } = f.properties as { id: string; name: string };
      return { id, name, position, distance: Math.hypot(p.x - x, p.y - y) };
    })
    .sort((a, b) => a.distance - b.distance)[0];
}
