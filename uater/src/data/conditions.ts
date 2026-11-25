import { snapshot } from "./realSnapshot";

/* =====================================================================
   Condition data model. One shared object per watershed and condition feeds
   Today, Explore, Technical Details, What changed and Water Journey.
   Raw measured values stay separate from the Uater interpretation (percent of typical).
   ===================================================================== */
export type Watershed = "Ipswich" | "Parker";
export type ConditionId = "rain" | "river" | "ground";
/** LIVE: the app is calling an API now. REAL DATA SNAPSHOT: copied from a real source at a recorded time. ILLUSTRATIVE: placeholder. */
export type DataStatus = "live" | "snapshot" | "illustrative";
export const dataStatusLabel: Record<DataStatus, string> = { live: "Live", snapshot: "Real data snapshot", illustrative: "Illustrative" };

export type Source = "USGS" | "NOAA / NWS";
export type Station = {
  id: string; // e.g. "USGS 01101500" or "MA-XMW 78"
  code: string; // agency station code
  name: string;
  place: string;
  kind: ConditionId;
  watershed: Watershed;
  lat: number;
  lon: number;
  source: Source;
  /** True when the station sits outside the exact watershed boundary. */
  nearby?: boolean;
};

export type Measurement = {
  watershed: Watershed;
  condition: ConditionId;
  station: Station;
  current: number;
  typical: number;
  /** Groundwater only: deepest recorded level for this date (feet below land surface). */
  deepest?: number;
  /** Groundwater only: typical range (25th to 75th percentile depth) for this date. */
  range?: { shallow: number; deep: number };
  unit: string;
  unitLong: string;
  percentOfTypical: number;
  source: Source;
  status: DataStatus;
  /** When the measurement was taken (ISO), or end of the reporting period for rainfall. */
  measuredAt: string;
  /** When this snapshot was retrieved (ISO). */
  retrievedAt: string;
  /** Rainfall: reporting window and data completeness. */
  window?: { days: number; reported: number; end: string };
  provisional?: boolean;
  /** Short plain-language method for the percentage. */
  method: string;
  typicalNote: string;
};

const S = snapshot;
const retrievedAt = S.fetchedAt;
const round = (n: number, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

const stationDefs: Station[] = [
  { id: "USGS 01101500", code: "01101500", name: "Ipswich River at South Middleton", place: "South Middleton, MA", kind: "river", watershed: "Ipswich", lat: S.ipswich.river.lat, lon: S.ipswich.river.lon, source: "USGS" },
  { id: "USGS 01102000", code: "01102000", name: "Ipswich River near Ipswich", place: "Ipswich, MA", kind: "river", watershed: "Ipswich", lat: S.ipswich.river2.lat, lon: S.ipswich.river2.lon, source: "USGS" },
  { id: "MA-XMW 78", code: "423401071093801", name: "MA-XMW 78", place: "Wilmington, MA", kind: "ground", watershed: "Ipswich", lat: S.ipswich.ground.lat, lon: S.ipswich.ground.lon, source: "USGS" },
  { id: "NOAA GHCN USC00194744", code: "USC00194744", name: "Middleton rainfall station", place: "Middleton, MA", kind: "rain", watershed: "Ipswich", lat: S.ipswich.rain.lat, lon: S.ipswich.rain.lon, source: "NOAA / NWS" },
  { id: "USGS 01101000", code: "01101000", name: "Parker River at Byfield", place: "Byfield, MA", kind: "river", watershed: "Parker", lat: S.parker.river.lat, lon: S.parker.river.lon, source: "USGS" },
  { id: "MA-NIW 27", code: "424520070562401", name: "MA-NIW 27", place: "Newbury, MA", kind: "ground", watershed: "Parker", lat: S.parker.ground.lat, lon: S.parker.ground.lon, source: "USGS" },
  { id: "NOAA GHCN USC00195285", code: "USC00195285", name: "Newburyport rainfall station", place: "Newburyport, MA", kind: "rain", watershed: "Parker", lat: S.parker.rain.lat, lon: S.parker.rain.lon, source: "NOAA / NWS", nearby: true },
];
export const stations = stationDefs;
export const stationById = (id: string) => stationDefs.find((s) => s.id === id);

type RiverRaw = { current: number; typical: number; measuredAt: string; provisional: boolean };
type GroundRaw = RiverRaw & { recordMax: number; p25: number; p75: number };
const river = (ws: Watershed, st: Station, r: RiverRaw): Measurement => ({
  watershed: ws, condition: "river", station: st, current: r.current, typical: r.typical, unit: "ft³/s", unitLong: "cubic feet per second",
  percentOfTypical: round((r.current / r.typical) * 100), source: "USGS", status: "snapshot", measuredAt: r.measuredAt, retrievedAt, provisional: r.provisional,
  method: "Current streamflow divided by the median streamflow for this calendar date over the gauge's period of record, times 100.",
  typicalNote: "Typical is the median daily streamflow for this date over the full USGS period of record at this gauge.",
});
const ground = (ws: Watershed, st: Station, r: GroundRaw): Measurement => ({
  watershed: ws, condition: "ground", station: st, current: r.current, typical: r.typical, deepest: r.recordMax, range: { shallow: r.p25, deep: r.p75 }, unit: "ft below land surface", unitLong: "feet below land surface",
  // Depth grows as groundwater falls, so the index runs from the record-deep level (0%) to the typical level (100%).
  percentOfTypical: Math.max(0, round(((r.recordMax - r.current) / (r.recordMax - r.typical)) * 100)),
  source: "USGS", status: "snapshot", measuredAt: r.measuredAt, retrievedAt, provisional: r.provisional,
  method: "The comparison scales from the deepest level on record for this date (0%) to the typical level (100%).",
  typicalNote: "Typical is the median groundwater depth for this date across the historical record for this monitoring well.",
});
type RainRaw = { total30: number; typical30: number; days30: number; lastDate: string; typicalYears: number };
const rain = (ws: Watershed, st: Station, r: RainRaw): Measurement => ({
  watershed: ws, condition: "rain", station: st, current: r.total30, typical: r.typical30, unit: "in", unitLong: "inches over 30 days",
  percentOfTypical: round((r.total30 / r.typical30) * 100), source: "NOAA / NWS", status: "snapshot", measuredAt: r.lastDate, retrievedAt,
  window: { days: 30, reported: r.days30, end: r.lastDate },
  method: `Rainfall total for the last 30 days divided by the average total for the same 30-day window in ${1991}–${2020} (${r.typicalYears} years), times 100.`,
  typicalNote: "Typical is the average 30-day total for the same dates, 1991–2020.",
});

const m: Record<Watershed, Record<ConditionId, Measurement>> = {
  Ipswich: { river: river("Ipswich", stationDefs[0], S.ipswich.river), ground: ground("Ipswich", stationDefs[2], S.ipswich.ground), rain: rain("Ipswich", stationDefs[3], S.ipswich.rain) },
  Parker: { river: river("Parker", stationDefs[4], S.parker.river), ground: ground("Parker", stationDefs[5], S.parker.ground), rain: rain("Parker", stationDefs[6], S.parker.rain) },
};
export const measurementFor = (w: Watershed, c: ConditionId): Measurement => m[w][c];
export const watershedOf = (river: string): Watershed => (river === "Parker" ? "Parker" : "Ipswich");
export const percentFor = (w: Watershed, c: ConditionId) => m[w][c].percentOfTypical;

/** Per-station reading, used by Explore (secondary gauges get their own typical and percentage). */
export function stationReading(id: string): Measurement | null {
  const main = Object.values(m).flatMap((x) => Object.values(x)).find((x) => x.station.id === id);
  if (main) return main;
  if (id === "USGS 01102000") return river("Ipswich", stationDefs[1], S.ipswich.river2);
  return null;
}

/* ---------- Interpretation bands (Uater language) ---------- */
export type Band = "Below typical" | "Typical" | "Above typical";
export const bandOf = (pct: number): Band => (pct < 95 ? "Below typical" : pct > 125 ? "Above typical" : "Typical");

/* ---------- Formatting ---------- */
export const fmtValue = (x: Measurement, v = x.current) => (x.condition === "ground" ? `${v.toFixed(2)} ft below land surface` : x.condition === "rain" ? `${v.toFixed(2)} in` : `${v < 10 ? v.toFixed(1) : Math.round(v)} ft³/s`);
const tz = { timeZone: "America/New_York" } as const;
export const fmtDateTime = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString("en-US", { ...tz, month: "short", day: "numeric", year: "numeric" })} · ${d.toLocaleTimeString("en-US", { ...tz, hour: "numeric", minute: "2-digit" })}`;
};
export const fmtDay = (day: string) => new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
export const updatedText = (x: Measurement) => (x.condition === "rain" ? `Through ${fmtDay(x.measuredAt)} (latest NOAA daily report)` : fmtDateTime(x.measuredAt));
export const retrievedText = (x: Measurement) => fmtDateTime(x.retrievedAt);
/** Compact attribution: source first, then the agency station ID, then the date. e.g. "USGS 01101000 · Nov 22". */
export const sourceShort = (x: Measurement) => (x.source === "USGS" ? "USGS" : "NWS");
export const sourceId = (x: Measurement) => `${sourceShort(x)} ${x.station.code}`;
export const fmtShortDate = (iso: string) => new Date(iso.length === 10 ? iso + "T12:00:00Z" : iso).toLocaleDateString("en-US", { timeZone: iso.length === 10 ? "UTC" : "America/New_York", month: "short", day: "numeric" });
export const sourceLine = (x: Measurement) => `${sourceId(x)} · ${fmtShortDate(x.measuredAt)}`;
export const measureName: Record<ConditionId, string> = { rain: "Rainfall", river: "River flow", ground: "Groundwater" };

/* ---------- What changed: real differences from the snapshot ---------- */
export type ChangePeriod = "day" | "7d" | "30d";
type Daily = Readonly<Record<string, number>>;
const dailyOf = (w: Watershed, c: "river" | "ground"): Daily => S[w === "Ipswich" ? "ipswich" : "parker"][c].daily as Daily;
const lastDays = (d: Daily) => Object.keys(d).sort();

export function changeText(w: Watershed, c: ConditionId, p: ChangePeriod): string {
  const arrow = (up: boolean) => (up ? "↑" : "↓");
  if (c === "rain") {
    const r = S[w === "Ipswich" ? "ipswich" : "parker"].rain;
    const [a, b] = p === "day" ? [r.lastDay, r.dayBefore] : p === "7d" ? [r.week.total, r.prevWeek.total] : [r.total30, r.prev30];
    if (b === undefined || a === undefined) return "No data";
    if (Math.abs(a - b) < 0.015) return "No change";
    if (p === "day") return `${arrow(a > b)} ${Math.abs(a - b).toFixed(2)} in`;
    return `${arrow(a > b)} ${Math.abs(Math.round(((a - b) / b) * 100))}%`;
  }
  const d = dailyOf(w, c);
  const days = lastDays(d);
  const idx = days.length - 1;
  const back = p === "day" ? 1 : p === "7d" ? 7 : 30;
  if (idx - back < 0) return "No data";
  const a = d[days[idx]], b = d[days[idx - back]];
  if (c === "ground") {
    const diff = a - b; // positive = deeper = lower groundwater
    return Math.abs(diff) < 0.05 ? "No change" : `${arrow(diff < 0)} ${Math.abs(diff).toFixed(2)} ft`;
  }
  const pct = Math.round(((a - b) / b) * 100);
  return Math.abs(pct) < 2 ? "No change" : `${arrow(pct > 0)} ${Math.abs(pct)}%`;
}
/** Direction of the underlying condition: -1 lower, 0 steady, 1 higher. */
export function changeDir(w: Watershed, c: ConditionId, p: ChangePeriod): number {
  const t = changeText(w, c, p);
  return t.includes("↑") ? 1 : t.includes("↓") ? -1 : 0;
}
export const changeNote = (w: Watershed, p: ChangePeriod) => {
  const days = lastDays(dailyOf(w, "river"));
  const end = days[days.length - 1];
  return `River flow and groundwater: daily values through ${fmtDay(end)}. Rainfall: NOAA daily totals through ${fmtDay(S[w === "Ipswich" ? "ipswich" : "parker"].rain.lastDate)}.${p === "7d" ? " Rainfall compares the last 7 days with the 7 days before." : ""}`;
};
