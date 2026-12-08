import { describe, expect, it } from "vitest";
import { estimateTrains } from "./trains";
import { toMinutes } from "./time";

const trip = {
  tripId: "1",
  stopTimes: [
    { stopId: "a", arrival: "06:00", departure: "06:00" },
    { stopId: "b", arrival: "06:04", departure: "06:06" },
    { stopId: "c", arrival: "06:12", departure: "06:12" },
  ],
};
const at = (time: string) => estimateTrains([trip], toMinutes(time));

describe("estimateTrains", () => {
  it("localiza o trem entre duas paradas", () => {
    expect(at("06:08")).toEqual([
      { tripId: "1", stopId: "b", nextStopId: "c", sinceMinutes: 2, nextInMinutes: 4 },
    ]);
  });

  it("considera o trem parado entre a chegada e a partida", () => {
    expect(at("06:05")[0]).toMatchObject({ stopId: "b", sinceMinutes: 0 });
  });

  it("não mostra o trem fora da viagem", () => {
    expect(at("05:59")).toEqual([]);
    expect(at("06:13")).toEqual([]);
  });
});
