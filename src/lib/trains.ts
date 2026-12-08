import { toMinutes } from "./time";
import type { Timetable } from "@/types";

export type TrainPosition = {
  /** Horário de partida da primeira parada (identifica a viagem). */
  departure: string;
  /** Índice da última parada por onde o trem passou. */
  stopIndex: number;
  sinceMinutes: number;
  /** Minutos até a próxima parada (0 se está na última). */
  nextInMinutes: number;
};

/**
 * Horários do sentido pedido. Paradas compartilhadas por duas linhas (Sobral) têm
 * dois grupos com o mesmo directionId, então o nome do sentido desempata.
 */
export function pickHorarios(
  timetables: Timetable[],
  directionId: number,
  sentido?: string,
): string[] {
  const groups = timetables.filter((g) => g.directionId === directionId);
  const match = groups.find((g) => g.sentido.trim() === sentido?.trim());
  return (match ?? groups[0])?.horarios ?? [];
}

/**
 * Onde cada trem deveria estar em `now`, só pela grade. A API não informa a viagem
 * de cada horário: ela é remontada pegando, em cada parada, o primeiro horário que
 * não é anterior ao da parada passada.
 *
 * @param stopTimes horários de cada parada, na ordem do itinerário
 */
export function estimateTrains(
  stopTimes: string[][],
  now: number,
): TrainPosition[] {
  const minutes = stopTimes.map((list) =>
    list.map(toMinutes).sort((a, b) => a - b),
  );
  const trains: TrainPosition[] = [];

  for (const departure of stopTimes[0] ?? []) {
    const trip = [toMinutes(departure)];
    for (const list of minutes.slice(1)) {
      const next = list.find((t) => t >= trip[trip.length - 1]);
      if (next === undefined) break;
      trip.push(next);
    }
    if (trip.length !== minutes.length) continue;
    if (now < trip[0] || now > trip[trip.length - 1]) continue;

    const stopIndex = trip.findLastIndex((t) => t <= now);
    trains.push({
      departure,
      stopIndex,
      sinceMinutes: now - trip[stopIndex],
      nextInMinutes: (trip[stopIndex + 1] ?? now) - now,
    });
  }
  return trains;
}
