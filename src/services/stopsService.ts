import { api } from "../api/axios";
import * as q from "@/static/queries";
import { isStaticSource, withStaticFeed } from "@/static/source";
// import type { Route } from "../types";

export async function getStops() {
  if (isStaticSource()) return withStaticFeed((f) => q.getStops(f));
  const res = await api.get("/api/stops");
  return res.data.stops;
}

export async function getStopById(stopId: string) {
  const res = await api.get(`/api/stops/${stopId}`);
  return res.data.timetables;
}

export async function getStopTimetables(
  stopId: string,
  directionId?: number,
  routeId?: string,
): Promise<ReturnType<typeof q.getStopTimetables>> {
  if (isStaticSource()) return withStaticFeed((f) => q.getStopTimetables(f, stopId, directionId, routeId));
  const res = await api.get(`/api/stops/${stopId}/timetables`, {
    params: { directionId, routeId },
  });
  return res.data;
}
