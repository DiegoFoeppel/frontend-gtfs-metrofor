import type { City } from "@/config/cities";
import fortaleza from "./fortaleza.json";
import sobral from "./sobral.json";
import cariri from "./cariri.json";
// gerado pelo backend a partir do shapes.txt do feed (`recife.json` aqui é só material de referência)
import recife from "./recife-lines.json";

export type Props = {
  lineCoords: [number, number][] | null; // [lng, lat], da linha selecionada
  cityView: { center: [number, number]; zoom: number };
};

export const inactiveOpacity = 0.35;

// traçado das linhas de cada cidade; o tipo obriga uma entrada por cidade de `config/cities`
type LineFeature = {
  type: string;
  id: string;
  geometry: { type: string; coordinates: number[][] };
  properties: { routeId: string };
};

const geojsonByCity: Record<City, { features: LineFeature[] }> = { fortaleza, sobral, cariri, recife };

export const allLines = {
  type: "FeatureCollection",
  features: Object.values(geojsonByCity).flatMap((g) => g.features),
};
