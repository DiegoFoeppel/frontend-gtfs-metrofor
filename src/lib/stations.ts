import { distanceMeters } from "@/lib/geo";
import type { Stop } from "@/types";

/** Baldeação: o mesmo lugar com um nome por linha ("Parangaba" e "Parangaba - NE"). */
const SUFFIX = /\s+-\s+(NE|AE|VLT)$/i;
const MAX_METERS = 300;

export const baseName = (name: string) => name.replace(SUFFIX, "");

const key = (name: string) =>
  baseName(name).normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

type Place = { name: string; position: [number, number] };

export const samePlace = (a: Place, b: Place) =>
  key(a.name) === key(b.name) &&
  distanceMeters(a.position[1], a.position[0], b.position[1], b.position[0]) <= MAX_METERS;

/** Agrupa o que é o mesmo lugar, na ordem em que cada um aparece. */
export function groupByPlace<T>(items: T[], place: (item: T) => Place): T[][] {
  const groups: T[][] = [];
  for (const item of items) {
    const group = groups.find((g) => samePlace(place(g[0]), place(item)));
    if (group) group.push(item);
    else groups.push([item]);
  }
  return groups;
}

/** Uma estação só por lugar; `stopIds` guarda todas as paradas do feed que ela reúne. */
export function mergeStops(stops: Stop[]): Stop[] {
  return groupByPlace(stops, (s) => ({ name: s.stopName, position: [s.stopLon, s.stopLat] })).map(
    (group) =>
      group.length === 1
        ? group[0]
        : { ...group[0], stopName: baseName(group[0].stopName), stopIds: group.map((s) => s.stopId) },
  );
}
