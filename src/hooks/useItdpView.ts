import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ItdpCityId } from "@/config/itdpCities";
import { isVisible, itdpLines, loadItdp, type ItdpCity, type ItdpStation } from "@/static/itdp";

const NO_CITIES: ItdpCity[] = [];

/** Cidades sem GTFS: os dados (todas aparecem no mapa) e a seleção na cidade escolhida. */
export function useItdpView(cityId: ItdpCityId | null) {
  const query = useQuery({
    queryKey: ["itdp"],
    queryFn: () => loadItdp(),
    staleTime: Infinity,
  });
  const [showAll, setShowAll] = useState(false);
  const [lineKey, setLineKey] = useState<string | null>(null);
  const [station, setStation] = useState<ItdpStation | null>(null);

  const city = query.data?.cities.find((c) => c.id === cityId);
  const lines = useMemo(
    () => itdpLines(city?.lines.filter((l) => isVisible(l, showAll)) ?? []),
    [city, showAll],
  );
  const stations = useMemo(
    () => city?.stations.filter((s) => isVisible(s, showAll)) ?? [],
    [city, showAll],
  );
  const line = lines.find((l) => l.key === lineKey) ?? null;

  // O que a câmera enquadra: a linha escolhida ou a cidade inteira.
  const selectedKey = line?.key;
  const focus = useMemo<[number, number][] | null>(() => {
    if (!city) return null;
    const segments = city.lines.filter((l) => `${l.mode}|${l.name}` === selectedKey);
    if (segments.length) return segments.flatMap((s) => s.coordinates);
    const [west, south, east, north] = city.bounds;
    return [
      [west, south],
      [east, north],
    ];
  }, [city, selectedKey]);

  const clear = () => {
    setLineKey(null);
    setStation(null);
  };

  return {
    cities: query.data?.cities ?? NO_CITIES,
    city,
    isError: query.isError,
    retry: () => query.refetch(),
    lines,
    stations,
    line,
    station,
    focus,
    showAll,
    setShowAll: (value: boolean) => {
      // o que estava selecionado pode deixar de aparecer
      clear();
      setShowAll(value);
    },
    selectLine: (key: string) => {
      setStation(null);
      setLineKey(key);
    },
    selectStation: (value: ItdpStation) => {
      setLineKey(null);
      setStation(value);
    },
    clear,
  };
}

export type ItdpView = ReturnType<typeof useItdpView>;
