# Uater

Uater is a mobile-first prototype for residents of the **Ipswich River** and **Parker River** watersheds in Massachusetts. It turns rainfall, river flow and groundwater into one simple "percent of typical" picture, with the real measurements behind it.

## Features

- **Ipswich River and Parker River**: switch watershed from onboarding or the river selector. Stations, values and map markers follow the selected river.
- **Today**: animated river scene for **Rainfall**, **River Flow** and **Groundwater**, a compact data-source pill, **What changed?** and **Water Journey**.
- **Explore**: a full-screen OpenStreetMap map with **Conditions / Monitoring / Community** modes, Map / List, filters, search, locate me, zoom, legend, selected markers and a three-state bottom sheet (peek, expanded) with **View station** and **Save place**.
- **Technical Details**: measured value, Uater comparison, station, source, updated time, and "What does typical mean?" for each condition.
- **Water Journey**: tappable watershed painting that explains how rain, soil, groundwater, river and estuary connect.
- **Community**: observations, missions, projects (PIE-Rivers inventory), places, events, My River, settings.
- **Monitoring stations** and a **real-source hydrologic data structure** (USGS and NOAA/NWS).

## Requirements

- Node.js 20 or newer (22 recommended; see `.nvmrc`)
- npm

## Installation

```bash
npm install
```

## Run locally

```bash
npm run dev
```

Open the address Vite prints (default http://localhost:5173). On a phone, use a narrow browser window or device mode.

## Production build

```bash
npm run build
```

## Preview build

```bash
npm run preview
```

Other scripts: `npm run typecheck` (TypeScript check) and `npm run fetch:data` (refresh the real-data snapshot).

## Project structure

```text
index.html               Vite entry (no Figma slots)
public/                  Static files (favicon)
scripts/
  fetch-real-data.mjs    Fetches USGS and NOAA values into src/data/realSnapshot.ts
src/
  main.tsx, Root.tsx     App entry and top-level navigation (onboarding, Today, extended screens)
  App.tsx                Today screen (river scene, condition rail, What changed, Water Journey entry)
  assets/                Local images, illustrations, textures and SVG wordmark and waves
  design-system/         Tokens (tokens.css), icons.tsx (single icon + marker system),
                         DataSource.tsx, charts.tsx, projects.tsx, bottom navigation, shared styles
  extended/              Explore, Technical Details, station and detail pages, Water Journey,
                         Contribute, Events, My River, Settings, shared store (core.tsx)
  onboarding/            Onboarding, animated wordmark, river picker and switcher
  data/                  conditions.ts (data model) and realSnapshot.ts (generated snapshot)
  services/              Live API layer: usgs.ts, weather.ts, config.ts
```

Design tokens (colors, type, spacing, radii, borders) live in `src/design-system/tokens.css`. Every icon and map marker comes from `src/design-system/icons.tsx`: one concept, one drawing.

## Data sources

| Condition | Source | Station examples |
|---|---|---|
| River flow | USGS streamflow (parameter 00060), ft³/s | 01101500 and 01102000 (Ipswich), 01101000 (Parker, Byfield) |
| Groundwater | USGS depth to water (72019), feet below land surface | MA-XMW 78 Wilmington, MA-NIW 27 Newbury |
| Rainfall | NOAA NCEI GHCN-Daily precipitation (NWS Cooperative Observer stations), inches | USC00194744 Middleton, USC00195285 Newburyport |

"Percent of typical" is derived by Uater, not a field returned by a source. See `docs/REAL-DATA.md` for the formulas (river flow and rainfall divide by a historical typical; groundwater runs from the record-deep level to the typical level because a larger depth means lower groundwater).

Three labels are used consistently:

- **Live**: the app is calling an API right now. Not enabled by default.
- **Real data snapshot**: real values copied at a recorded time into `src/data/realSnapshot.ts`. This is what the app shows today.
- **Illustrative**: prototype or fallback content. This includes the trend-chart shapes between real points, water-quality sites, municipal water use, community observations, missions, events and projects.

### Where things live

- **Snapshot (fallback) data**: `src/data/realSnapshot.ts` (generated, do not edit by hand).
- **Data model and the percentage formulas**: `src/data/conditions.ts`.
- **Live API calls**: `src/services/usgs.ts` and `src/services/weather.ts`. Responses use the `LiveReading` type, which is kept separate from snapshot data.
- **Stations and markers on the map**: built from `stations` in `src/data/conditions.ts` (see `src/extended/data.ts`).

### Changing watershed data

1. Edit the `stationDefs` list and the `m` table in `src/data/conditions.ts` (station IDs, names, locations, source).
2. Edit the station IDs in `scripts/fetch-real-data.mjs`.
3. Run `npm run fetch:data` to regenerate `src/data/realSnapshot.ts`.

### Replacing the snapshot with live data

`src/services` already fetches the same quantities from the public APIs. To go live, call `fetchStreamflow`, `fetchGroundwaterDepth`, `fetchDailyStats` and `fetchRainfallTotal` where `src/data/conditions.ts` builds each `Measurement`, then set its `status` to `"live"`. Keep the snapshot as the fallback when a request fails and show "No current reading available" if there is no fallback. The browser must be allowed to call these hosts (CORS); if it is not, proxy them through your own server and set the URLs in `.env`.

## Environment variables

None are required. The USGS and NOAA endpoints are public and need no key. To override the endpoints:

```bash
cp .env.example .env
```

then edit `.env`. `.env` is git-ignored. Never commit keys or credentials.

## Map

Explore uses a lightweight built-in OpenStreetMap tile map (`src/extended/MapView.tsx`): pan, zoom, keyboard control, markers and attribution. Tiles come from `tile.openstreetmap.org`; please follow the OpenStreetMap tile usage policy for production traffic and use your own tile provider if needed. Attribution to OpenStreetMap contributors is shown on the map.

## Accessibility

Interactive controls keep a minimum 44 x 44 px touch target (visible controls can be smaller). Icon-only controls have `aria-label`s, sheets use dialog roles with Escape to close, and reduced-motion preferences are respected.

## Tech notes

- React 19, Vite, TypeScript, Tailwind CSS v4 (only for base styles) and hand-written CSS.
- Fonts (Figtree and Rubik) load from Google Fonts in `src/index.css`.
- Navigation is state-driven, not URL-driven, so browser back and deep links are not wired.
