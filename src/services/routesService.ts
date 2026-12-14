import { api } from "../api/axios";
import type { Trip } from "@/types";
import * as q from "@/static/queries";
import { isStaticSource, withStaticFeed } from "@/static/source";

export async function check() {
  const res = await api.get("/api/routes/health");
  return res.data;
}

export async function getRoutes() {
  if (isStaticSource()) return withStaticFeed((f) => q.getRoutes(f));
  const res = await api.get("/api/routes");

  return res.data.routes;
}

export async function getRouteById(routeId: string) {
  const res = await api.get(`/api/route/${routeId}`);
  return res.data.route;
}

export async function getStopsByRouteId(routeId: string, directionId: number) {
  if (isStaticSource()) return withStaticFeed((f) => q.getStopsByRouteId(f, routeId, directionId));
  let endpoint = `/api/routes/${routeId}/stops`;
  if (directionId != null) {
    endpoint += `?directionId=${directionId}`;
  }
  const res = await api.get(endpoint);
  return res.data;
}
// export async function getRoutesAndStops() {
//   const res = await api.get(`/api/routes/stops`);
//   return res.data;
// }

export async function getRouteTrips(
  routeId: string,
  directionId: number,
): Promise<Trip[]> {
  if (isStaticSource()) return withStaticFeed((f) => q.getRouteTrips(f, routeId, directionId));
  const res = await api.get(`/api/routes/${routeId}/trips`, {
    params: { directionId },
  });
  return res.data.trips;
}

export type TravelTime = {
  trips: number;
  minMinutes: number;
  minutes: number;
  maxMinutes: number;
};

export async function getTravelTime(
  routeId: string,
  from: string,
  to: string,
  directionId: number,
  date?: string,
): Promise<TravelTime> {
  if (isStaticSource()) return withStaticFeed((f) => q.getTravelTime(f, routeId, from, to, directionId, date));
  const res = await api.get(`/api/routes/${routeId}/travel-time`, {
    params: { from, to, directionId, date },
  });
  return res.data;
}
