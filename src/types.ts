export type Stop = {
  stopId: string;
  stopCode: string;
  stopName: string;
  stopLat: number;
  stopLon: number;
  /** Só na baldeação: todas as paradas do feed reunidas nesta estação. */
  stopIds?: string[];
};

export type Line = {
  routeId: string;
  routeShortName: string | null;
  routeLongName: string;
  routeColor: string;
  routeDesc: string;
  routeTextColor: string;
};

export type Route = {
  routeId: string;
  agencyId: string;
  cityId: string;
  routeShortName: string | null;
  routeLongName: string;
  routeDesc: string;
  routeType: number;
  routeUrl: string;
  routeColor: string;
  routeTextColor: string;
  stopCount?: number;
};

export type Timetable = {
  routeId: string;
  directionId: number;
  sentido: string;
  horarios: string[];
};

export type Trip = {
  tripId: string;
  stopTimes: { stopId: string; arrival: string; departure: string }[];
};

export type { City } from "@/config/cities";

export type Direction = {
  id: number;
  label: string;
};

export type SelectProps = {
  directions: Direction[];
  direction: number;
  onValueChange: (value: string) => void;
};

export type CompleteRoute = {
  type: string;
  id: string;
  geometry: {
    coordinates: [number, number][];
    type: string;
  };
  properties: {
    name: string;
    description: string;
    routeId: string;
    color: string;
    cityId: string;
    type: number;
    stopCount?: number;
  };
};

export type LineInfoProps = {
  line: CompleteRoute;
  clearLine: () => void;
};

export type StopTimetables = {
  timetables?: Timetable[];
  nextDepartures?: string[];
};

export type LineStopsResponse = {
  stops: Stop[];
  directions: Direction[];
};

export type CameraPadding = {
  top: number;
  bottom: number;
  left: number;
  right: number;
};
