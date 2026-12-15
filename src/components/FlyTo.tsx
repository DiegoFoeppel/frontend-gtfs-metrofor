import { useEffect, useRef } from "react";
import { LngLatBounds, type Map as MapLibreMap } from "maplibre-gl";
import { useMap } from "./ui/map";
import type { CameraPadding } from "@/types";

type Props = {
  /** `null`: quem enquadra a cidade é `lineCoords`. */
  cityCenter: [number, number] | null;
  cityZoom: number;
  stopCenter: [number, number] | null;
  lineCoords: [number, number][] | null;
  /** Área coberta pelo painel (lateral no desktop, inferior no mobile). */
  padding: CameraPadding;
};

// Área de referência (desktop) onde o zoom padrão da cidade foi ajustado. Em áreas
// menores o zoom diminui para a cidade continuar à vista.
const REF_W = 700;
const REF_H = 500;

/** Reduz o zoom da cidade conforme o espaço realmente livre (tela menos painel). */
function zoomForViewport(map: MapLibreMap, base: number, p: CameraPadding) {
  const { clientWidth: w, clientHeight: h } = map.getContainer();
  const freeW = Math.max(w - p.left - p.right, 1);
  const freeH = Math.max(h - p.top - p.bottom, 1);
  const shrink = Math.min(1, freeW / REF_W, freeH / REF_H);
  return base + Math.log2(shrink);
}

/** Controla a câmera: cidade → estação → linha, respeitando o painel aberto. */
export function MapCamera({
  cityCenter,
  cityZoom,
  stopCenter,
  lineCoords,
  padding,
}: Props) {
  const { map, isLoaded } = useMap();

  // padding lido via ref: abrir/fechar o painel não deve mover a câmera.
  const paddingRef = useRef(padding);
  useEffect(() => {
    paddingRef.current = padding;
  }, [padding]);

  // escolher uma estação ou linha de outra cidade pelo mapa troca a cidade: a escolha manda
  const hasFocusRef = useRef(false);
  useEffect(() => {
    hasFocusRef.current = !!(stopCenter || lineCoords);
  }, [stopCenter, lineCoords]);

  const cityLng = cityCenter?.[0];
  const cityLat = cityCenter?.[1];
  useEffect(() => {
    if (!map || !isLoaded || cityLng == null || cityLat == null || hasFocusRef.current) return;
    map.flyTo({
      center: [cityLng, cityLat],
      zoom: zoomForViewport(map, cityZoom, paddingRef.current),
      padding: paddingRef.current,
      duration: 1000,
      essential: true,
    });
  }, [map, isLoaded, cityLng, cityLat, cityZoom]);

  const stopLng = stopCenter?.[0];
  const stopLat = stopCenter?.[1];
  useEffect(() => {
    if (!map || !isLoaded || stopLng == null || stopLat == null) return;
    map.flyTo({
      center: [stopLng, stopLat],
      zoom: Math.max(map.getZoom(), 14.5),
      padding: paddingRef.current,
      duration: 800,
      essential: true,
    });
  }, [map, isLoaded, stopLng, stopLat]);

  useEffect(() => {
    if (!map || !isLoaded || !lineCoords?.length) return;
    const bounds = lineCoords.reduce(
      (b, c) => b.extend(c),
      new LngLatBounds(lineCoords[0], lineCoords[0]),
    );
    const p = paddingRef.current;
    map.fitBounds(bounds, {
      padding: {
        top: p.top + 48,
        bottom: p.bottom + 48,
        left: p.left + 48,
        right: p.right + 48,
      },
      duration: 800,
      maxZoom: 15,
      // O flyTo grava o padding do painel no mapa; sem isto o fitBounds soma os dois e, em
      // tela pequena, "Map cannot fit within canvas" faz ele não enquadrar a linha.
      absolutePadding: true,
    });
  }, [map, isLoaded, lineCoords]);

  return null;
}
