import { useEffect, useMemo, useRef } from "react";
import type { ExpressionSpecification, GeoJSONSource, MapMouseEvent } from "maplibre-gl";
import { useMap } from "@/components/ui/map";
import { STATION_LAYER, stationAt } from "@/lib/stationLayer";

const SOURCE = "stations";
const HALO_LAYER = "station-halo";
const LAYERS = [HALO_LAYER, STATION_LAYER];
/** Abaixo disto (país inteiro) os pontos virariam um borrão: só as linhas aparecem. */
const MIN_ZOOM = 7;

export type StationDot = {
  id: string;
  name: string;
  position: [number, number];
  /** Contorno: a cor da linha, ou escuro nas baldeações. */
  color: string;
  /** Fora da linha selecionada. */
  faded: boolean;
  /** Fora de operação. */
  muted: boolean;
  active: boolean;
};

/** Raio que cresce com o zoom; o da estação selecionada é maior. */
const radius = (extra: number): ExpressionSpecification => {
  const at = (size: number, active: number): ExpressionSpecification => [
    "case",
    ["get", "active"],
    active + extra,
    size + extra,
  ];
  return ["interpolate", ["linear"], ["zoom"], 7, at(2, 4.5), 11, at(4, 7), 15, at(7, 10)];
};

const OPACITY: ExpressionSpecification = ["case", ["get", "faded"], 0.35, ["get", "muted"], 0.5, 1];

type Props = { stations: StationDot[]; onSelect: (id: string) => void };

/**
 * Todas as estações como círculos desenhados pelo próprio mapa: mais limpo e bem mais leve
 * que um elemento na página por estação.
 */
export function StationDots({ stations, onSelect }: Props) {
  const { map, isLoaded } = useMap();

  const data = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: stations.map(({ position, ...properties }) => ({
        type: "Feature" as const,
        properties,
        geometry: { type: "Point" as const, coordinates: position },
      })),
    }),
    [stations],
  );

  const selectRef = useRef(onSelect);
  useEffect(() => {
    selectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    if (!map || !isLoaded) return;

    map.addSource(SOURCE, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    map.addLayer({
      id: HALO_LAYER,
      type: "circle",
      source: SOURCE,
      minzoom: MIN_ZOOM,
      filter: ["get", "active"],
      paint: { "circle-radius": radius(6), "circle-color": "#3b82f6", "circle-opacity": 0.4 },
    });
    map.addLayer({
      id: STATION_LAYER,
      type: "circle",
      source: SOURCE,
      minzoom: MIN_ZOOM,
      // a selecionada por cima das vizinhas
      layout: { "circle-sort-key": ["case", ["get", "active"], 1, 0] },
      paint: {
        "circle-radius": radius(0),
        "circle-color": "#ffffff",
        "circle-stroke-color": ["get", "color"],
        "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 7, 1, 11, 2, 15, 3],
        "circle-opacity": OPACITY,
        "circle-stroke-opacity": OPACITY,
      },
    });

    // as linhas entram depois (ou sobem quando selecionadas): as estações voltam para cima
    const keepOnTop = () => {
      if (!LAYERS.every((id) => map.getLayer(id))) return;
      const top = map.getLayersOrder().slice(-LAYERS.length);
      if (LAYERS.every((id, i) => top[i] === id)) return;
      for (const id of LAYERS) map.moveLayer(id);
    };
    const click = (e: MapMouseEvent) => {
      const station = stationAt(map, e.point);
      if (station) selectRef.current(station.id);
    };
    let over = false;
    const move = (e: MapMouseEvent) => {
      const hit = !!stationAt(map, e.point);
      if (hit) map.getCanvas().style.cursor = "pointer";
      else if (over) map.getCanvas().style.cursor = "";
      over = hit;
    };

    map.on("styledata", keepOnTop);
    map.on("click", click);
    map.on("mousemove", move);

    return () => {
      map.off("styledata", keepOnTop);
      map.off("click", click);
      map.off("mousemove", move);
      try {
        for (const id of LAYERS) if (map.getLayer(id)) map.removeLayer(id);
        if (map.getSource(SOURCE)) map.removeSource(SOURCE);
      } catch {
        // o mapa já pode ter sido desmontado
      }
    };
  }, [map, isLoaded]);

  useEffect(() => {
    if (!map || !isLoaded) return;
    map.getSource<GeoJSONSource>(SOURCE)?.setData(data);
  }, [map, isLoaded, data]);

  return null;
}
