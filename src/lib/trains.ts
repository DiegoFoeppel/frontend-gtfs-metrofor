import { toMinutes } from "./time";
import type { Trip } from "@/types";

export type TrainPosition = {
  tripId: string;
  /** Parada onde o trem está ou a última por onde passou. */
  stopId: string;
  nextStopId?: string;
  /** Minutos desde que saiu da parada (0 se ainda está nela). */
  sinceMinutes: number;
  /** Minutos até a próxima parada (0 se está na última). */
  nextInMinutes: number;
};

/** Onde cada trem deveria estar em `now`, só pela grade programada. */
export function estimateTrains(trips: Trip[], now: number): TrainPosition[] {
  return trips.flatMap(({ tripId, stopTimes }) => {
    const last = stopTimes[stopTimes.length - 1];
    if (!last || now > toMinutes(last.departure)) return [];

    const index = stopTimes.findLastIndex((s) => toMinutes(s.arrival) <= now);
    if (index < 0) return [];

    const current = stopTimes[index];
    const next = stopTimes[index + 1];
    return [
      {
        tripId,
        stopId: current.stopId,
        nextStopId: next?.stopId,
        sinceMinutes: Math.max(0, now - toMinutes(current.departure)),
        nextInMinutes: next ? toMinutes(next.arrival) - now : 0,
      },
    ];
  });
}
