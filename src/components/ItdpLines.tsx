import { useEffect, useMemo, useRef } from "react";
import type { GeoJSONSource, MapLayerMouseEvent } from "maplibre-gl";
import { useMap } from "@/components/ui/map";
import { stationAt } from "@/lib/stationLayer";
import { ITDP_LINE_LAYERS, MODES, itdpSegments, type ItdpCity } from "@/static/itdp";

const SOURCE = "itdp-lines";
type Props = {
  cities: ItdpCity[];
  showAll: boolean;
  activeLine: { cityId: string; key: string } | null;
  dimmed: boolean;
  onSelectLine: (cityId: string, key: string) => void;
};

/**
 * Os traçados das cidades sem GTFS numa fonte só (uma camada por trecho deixava o mapa lento).
 * Duas camadas porque o tracejado, do que não opera, não varia por feição.
 */
export function ItdpLines({ cities, showAll, activeLine, dimmed, onSelectLine }: Props) {
  const { map, isLoaded } = useMap();

  const data = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: itdpSegments(cities, showAll).map(({ cityId, line, segment }) => ({
        type: "Feature" as const,
        properties: {
          cityId,
          key: line.key,
          name: line.name,
          color: MODES[line.mode].color,
          operating: segment.status === "operating",
        },
        geometry: { type: "LineString" as const, coordinates: segment.coordinates },
      })),
    }),
    [cities, showAll],
  );

  const selectRef = useRef(onSelectLine);
  useEffect(() => {
    selectRef.current = onSelectLine;
  }, [onSelectLine]);

  useEffect(() => {
    if (!map || !isLoaded) return;
    map.addSource(SOURCE, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    const [solid, dashed] = ITDP_LINE_LAYERS;
    for (const id of ITDP_LINE_LAYERS) {
      map.addLayer({
        id,
        type: "line",
        source: SOURCE,
        filter: ["==", ["get", "operating"], id === solid],
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": 6,
          ...(id === dashed && { "line-dasharray": [2, 2] }),
        },
      });
    }

    const click = (e: MapLayerMouseEvent) => {
      const properties = e.features?.[0]?.properties;
      if (properties && !stationAt(map, e.point)) selectRef.current(properties.cityId, properties.key);
    };
    const enter = () => (map.getCanvas().style.cursor = "pointer");
    const leave = () => (map.getCanvas().style.cursor = "");
    for (const id of ITDP_LINE_LAYERS) {
      map.on("click", id, click);
      map.on("mouseenter", id, enter);
      map.on("mouseleave", id, leave);
    }

    return () => {
      for (const id of ITDP_LINE_LAYERS) {
        map.off("click", id, click);
        map.off("mouseenter", id, enter);
        map.off("mouseleave", id, leave);
      }
      try {
        for (const id of ITDP_LINE_LAYERS) if (map.getLayer(id)) map.removeLayer(id);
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

  const cityId = activeLine?.cityId ?? "";
  const key = activeLine?.key ?? "";
  useEffect(() => {
    if (!map || !isLoaded) return;
    ITDP_LINE_LAYERS.forEach((id, i) => {
      if (!map.getLayer(id)) return;
      map.setPaintProperty(id, "line-opacity", [
        "case",
        ["all", ["==", ["get", "cityId"], cityId], ["==", ["get", "key"], key]],
        1,
        dimmed ? 0.35 : i === 0 ? 1 : 0.6,
      ]);
    });
  }, [map, isLoaded, cityId, key, dimmed]);

  return null;
}
