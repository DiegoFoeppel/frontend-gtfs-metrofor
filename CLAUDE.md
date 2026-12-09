# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Vite dev server
- `npm run build` — `tsc -b && vite build`
- `npm run lint` — ESLint
- `npm test` — Vitest, single run (`npm run test:watch` for watch mode)
- Single test file: `npx vitest run src/lib/time.test.ts`; by name: `npx vitest run -t "name"`

Tests live next to the source (`src/**/*.test.{ts,tsx}`), run in jsdom with `src/test/setup.ts`; Vitest globals are off (import `describe`/`it`/`expect`).

## Setup

- Needs `.env` with `VITE_API_URL` — the base URL of the separate GTFS backend (this repo is frontend only). `src/api/axios.ts` creates the shared axios instance.
- `@/` aliases `src/`.
- UI text is pt-BR.

## Architecture

Single-page map app for Metrofor (Ceará) GTFS data: Fortaleza, Sobral and Cariri are independent networks. No page routing; `react-router` is used only for the `?cidade=` query param.

- **Entry**: `main.tsx` (BrowserRouter) → `App.tsx` (ThemeProvider, React Query) → `components/Map.tsx`, which owns the selected stop/line state and the map camera padding (so the map centers in the area not covered by the panel).
- **Two data sources are merged**:
  - Backend API (`services/*Service.ts` → React Query hooks in `hooks/routes.ts`, `hooks/stops.ts`): routes, stops, timetables, travel time. Static feed, so some queries use `staleTime: Infinity`.
  - Bundled GeoJSON line shapes in `src/data/{fortaleza,sobral,cariri}.json` (GTFS has no `shapes.txt`). `hooks/use-lines.tsx` (`useCompleteRoutes`) joins them by `properties.routeId` with API routes, overriding name/color/city from the API and dropping shapes with no matching route.
- **City handling**: `data/index.ts` holds per-city center/zoom/geojson; `hooks/useCidadeParams.ts` reads `?cidade=` and falls back to `fortaleza`. Adding a city means updating `CIDADES_VALIDAS`, `data/index.ts`, and the `City` type in `types.ts`.
- **Side panel**: `AppSidebar.tsx` is a desktop sidebar / mobile bottom-sheet drawer (snap points) that shows `ListContent` (lines/stops list with search, city filter, locate button), `StationInfo` (`StopContent`: next trains + timetable grid) or `LineInfo` (itinerary, direction select, travel time) depending on selection.
- **Map**: `components/ui/map.tsx` wraps MapLibre GL (`maplibre-gl`); `FlyTo.tsx` (`MapCamera`) drives the camera; `Lines.tsx` renders line layers. `leaflet`/`react-leaflet` are also in dependencies.
- **Helpers**: `lib/time.ts` (GTFS time handling), `lib/geo.ts`, `hooks/useNearestStop.ts` ("closest stop to me"), `useNow.ts`.
- `components/ui/` is shadcn-generated (config in `components.json`, built on `@base-ui/react`); Tailwind v4 via `@tailwindcss/vite`.

`todo.txt` holds the product requirements and notes on known feed quirks (single `service_id` for all days, 2025-only holidays, duplicated stops at transfer stations like Parangaba, repeated stop names — always key on `stopId`).

## Workflow

Commit in small, separate commits split by concern rather than one large commit. Don't go to the other extreme: a trivial change (e.g. swapping an icon, adding a label) doesn't get its own commit — group it with related changes (such as other UI tweaks) to avoid spamming the history.
