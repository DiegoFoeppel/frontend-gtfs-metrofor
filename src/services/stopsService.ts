import { api } from "../api/axios";
// import type { Route } from "../types";

export async function getStops() {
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
) {
  const res = await api.get(`/api/stops/${stopId}/timetables`, {
    params: { directionId, routeId },
  });
  return res.data;
}
