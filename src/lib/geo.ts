import { CITIES, type City } from "@/config/cities";
import type { Stop } from "@/types";

/** Distância em metros entre dois pontos (fórmula de Haversine). */
export function distanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Cidade da parada: a de centro mais próximo (as redes ficam longe umas das outras). */
export function cityOfStop(stop: Stop): City {
  const distance = ({ center: [lon, lat] }: (typeof CITIES)[number]) =>
    distanceMeters(stop.stopLat, stop.stopLon, lat, lon);
  return CITIES.reduce((best, c) => (distance(c) < distance(best) ? c : best)).value;
}

export function nearestStop(
  stops: Stop[],
  lat: number,
  lon: number,
): { stop: Stop; distance: number } | null {
  let best: { stop: Stop; distance: number } | null = null;
  for (const stop of stops) {
    const distance = distanceMeters(lat, lon, stop.stopLat, stop.stopLon);
    if (!best || distance < best.distance) best = { stop, distance };
  }
  return best;
}

