import type { Layer } from "./data";
import { measurementFor, type Watershed } from "../data/conditions";

/* "Today" is the date of the real data snapshot. Headline values are real; the chart series between them are ILLUSTRATIVE trend shapes anchored to the real current and typical values. */
export const REF = "2026-11-22";
export type PeriodId = "today" | "7d" | "30d" | "90d" | "6m" | "12m" | "custom";
export type Period = { id: PeriodId; start: string; end: string };

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (s: string, n: number) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const diffDays = (a: string, b: string) => Math.round((parse(a).getTime() - parse(b).getTime()) / 86400000);
const addMonths = (s: string, n: number) => {
  const d = parse(s);
  d.setMonth(d.getMonth() + n);
  return iso(d);
};

const md = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const mdy = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
export const fmtDate = (s: string) => mdy.format(parse(s));
export function formatRange(start: string, end: string) {
  if (start === end) return fmtDate(end);
  if (parse(start).getFullYear() === parse(end).getFullYear()) return `${md.format(parse(start))} – ${fmtDate(end)}`;
  return `${fmtDate(start)} – ${fmtDate(end)}`;
}

export const periodOptions: { id: PeriodId; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Past 7 days" },
  { id: "30d", label: "Past 30 days" },
  { id: "90d", label: "Past 90 days" },
  { id: "6m", label: "Past 6 months" },
  { id: "12m", label: "Past 12 months" },
];

export function periodFor(id: Exclude<PeriodId, "custom">): Period {
  const end = REF;
  const start =
    id === "today" ? end : id === "7d" ? addDays(end, -6) : id === "30d" ? addDays(end, -29) : id === "90d" ? addDays(end, -90) : id === "6m" ? addMonths(end, -6) : addMonths(end, -12);
  return { id, start, end };
}
export const periodLabel = (p: Period) => (p.id === "custom" ? "Custom" : periodOptions.find((o) => o.id === p.id)!.label);
export const rangeText = (p: Period) => formatRange(p.start, p.end);
export const periodContext = (p: Period) => `${periodLabel(p)} · ${rangeText(p)}`;

export type Aggregation = "single" | "daily" | "weekly" | "monthly";
export function aggregationFor(p: Period): Aggregation {
  const days = diffDays(p.end, p.start) + 1;
  return days <= 1 ? "single" : days <= 92 ? "daily" : days <= 200 ? "weekly" : "monthly";
}
export const aggregationLabel: Record<Aggregation, string> = { single: "Latest observation", daily: "Daily values", weekly: "Weekly averages", monthly: "Monthly averages" };

/* ---------- Sample series ---------- */
export let TYPICAL_RIVER_CFS = 90;
const TYPICAL_DEMAND_CFS = 14;

function riverAt(t: number, now: number) {
  if (t <= 29) {
    const f = (29 - t) / 29;
    return t === 0 ? now : 80 + (now - 80) * f + Math.sin((29 - t) * 1.3) * 2.5 * (1 - f);
  }
  return 80 + 12 * Math.sin((t - 29) / 31) + 2.5 * Math.sin((t - 29) * 1.3);
}
function demandAt(t: number) {
  const f = t <= 29 ? (29 - t) / 29 : 0;
  return t <= 29 ? 104 + 21 * f + Math.sin((29 - t) * 0.9) * 2.2 : 104 + 8 * Math.sin((t - 29) / 40) + Math.sin((t - 29) * 0.9) * 2.2;
}
/** Percent of typical for a measure on a day t days before the prototype date. */
export function layerAt(layer: Layer, now: number, t: number) {
  if (layer === "river") return riverAt(t, now);
  const g = (x: number) => (layer === "rain" ? 14 * Math.sin(x / 17) + 8 * Math.sin(x * 0.7) : 10 * Math.sin(x / 60 + 1));
  return now + (g(t) - g(0));
}

export type Point = { from: string; to: string; label: string; axis: string; river: number; demand: number; riverCfs: number; demandCfs: number; value: number; n: number };
const r1 = (x: number) => Math.round(x * 10) / 10;

export function groupsFor(p: Period): string[][] {
  const days: string[] = [];
  for (let d = p.start; d <= p.end; d = addDays(d, 1)) days.push(d);
  const agg = aggregationFor(p);
  const groups: string[][] = [];
  if (agg === "weekly") for (let i = 0; i < days.length; i += 7) groups.push(days.slice(i, i + 7));
  else if (agg === "monthly") {
    days.forEach((d) => {
      const last = groups[groups.length - 1];
      if (last && last[0].slice(0, 7) === d.slice(0, 7)) last.push(d);
      else groups.push([d]);
    });
  } else days.forEach((d) => groups.push([d]));
  return groups;
}

export function buildPoints(layer: Layer, now: number, p: Period): Point[] {
  const agg = aggregationFor(p);
  const groups = groupsFor(p);
  const mon = new Intl.DateTimeFormat("en-US", { month: "short" });
  const monY = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" });
  const mon2 = new Intl.DateTimeFormat("en-US", { month: "short", year: "2-digit" });
  return groups.map((g) => {
    const avg = (f: (t: number) => number) => g.reduce((s, d) => s + f(diffDays(REF, d)), 0) / g.length;
    const river = avg((t) => riverAt(t, now));
    const demand = avg(demandAt);
    const value = avg((t) => layerAt(layer, now, t));
    const from = g[0], to = g[g.length - 1];
    const label = agg === "monthly" ? monY.format(parse(from)) : agg === "weekly" ? `Week of ${md.format(parse(from))}` : fmtDate(from);
    const axis = agg === "monthly" ? mon2.format(parse(from)).replace(" ", " ’") : md.format(parse(from));
    return { from, to, label, axis: agg === "monthly" ? (mon.format(parse(from)) + " ’" + String(parse(from).getFullYear()).slice(2)) : axis, river: r1(river), demand: r1(demand), riverCfs: r1((river / 100) * TYPICAL_RIVER_CFS), demandCfs: r1((demand / 100) * TYPICAL_DEMAND_CFS), value: r1(value), n: g.length };
  });
}

export type Trend = { text: string; ok: boolean };
export function trendOf(points: Point[]): Trend {
  if (points.length < 3) return { text: "Not enough data for a trend in Today view. Choose a longer period.", ok: false };
  const q = Math.max(1, Math.floor(points.length / 4));
  const mean = (a: Point[]) => a.reduce((s, x) => s + x.value, 0) / a.length;
  const diff = mean(points.slice(-q)) - mean(points.slice(0, q));
  return { text: diff > 3 ? "Rising" : diff < -3 ? "Declining" : "Little change", ok: true };
}
export const meanOf = (points: Point[]) => r1(points.reduce((s, x) => s + x.value, 0) / points.length);

/* ---------- Rainfall and river response (illustrative, data-driven lag) ---------- */
const FLOW_GAIN_CFS_PER_INCH = 22;
const KERNEL = [0, 0.05, 0.15, 0.3, 0.25, 0.12, 0.07, 0.04, 0.02]; // days after rain; shape only, not a labelled lag
export const ECO_REF_CFS = 25;
export const RAIN_EVENT_IN = 0.5; // prototype threshold for the tooltip caution
const IMPORTANT_IN = 0.3;

/** Rain on the day t days before the prototype date. No rain in the most recent 10 days. */
const rainRaw = (t: number) => {
  if (t < 10) return 0;
  const r = Math.abs(Math.sin(t * 12.9898) * 43758.5453) % 1;
  return r > 0.8 ? ((r - 0.8) / 0.2) * 1.4 + 0.05 : 0;
};
let RAIN_SCALE = 1;
export function rainAt(t: number) {
  return Math.round(rainRaw(t) * RAIN_SCALE * 100) / 100;
}
export function flowAt(t: number, riverNow: number) {
  const base = (riverAt(t, riverNow) / 100) * TYPICAL_RIVER_CFS;
  let resp = 0;
  for (let k = 1; k < KERNEL.length; k++) resp += rainAt(t + k) * KERNEL[k] * FLOW_GAIN_CFS_PER_INCH;
  return base + resp;
}
export type RainPoint = { from: string; to: string; label: string; axis: string; rain: number; flow: number; pctOfTypical: number; n: number };
export function rainFlowPoints(p: Period, riverNow: number): RainPoint[] {
  const agg = aggregationFor(p);
  const base = buildPoints("river", riverNow, p);
  return groupsFor(p).map((g, i) => {
    const ts = g.map((d) => diffDays(REF, d));
    const rain = ts.reduce((s, t) => s + rainAt(t), 0);
    const flow = ts.reduce((s, t) => s + flowAt(t, riverNow), 0) / ts.length;
    return { from: g[0], to: g[g.length - 1], label: base[i].label, axis: base[i].axis, rain: Math.round(rain * 100) / 100, flow: r1(flow), pctOfTypical: r1((flow / TYPICAL_RIVER_CFS) * 100), n: agg === "single" ? 1 : g.length };
  });
}
/** Neutral, data-driven takeaway for the selected window (daily data inside the window). */
export function rainTakeaway(p: Period, riverNow: number): string {
  const events: string[] = [];
  let total = 0;
  for (let d = p.start; d <= p.end; d = addDays(d, 1)) {
    const t = diffDays(REF, d);
    total += rainAt(t);
    if (rainAt(t) >= IMPORTANT_IN) events.push(d);
  }
  if (total === 0) return "Little or no rainfall was recorded during the selected period, so there is no rainfall event to compare with river flow.";
  let responded = 0;
  events.forEach((e) => {
    const t0 = diffDays(REF, e);
    let peak = -Infinity;
    for (let k = 1; k <= 8; k++) if (t0 - k >= 0 && addDays(e, k) <= p.end) peak = Math.max(peak, flowAt(t0 - k, riverNow));
    if (peak - flowAt(t0, riverNow) > 3) responded++;
  });
  return responded >= 2
    ? "Rainfall events are followed by delayed, temporary river-flow responses during the selected period."
    : "Some rainfall in the selected period is followed by a delayed rise in river flow, but the pattern is limited in this window.";
}

/* ---------- Groundwater depth (physical metric: ft below land surface). Current and typical are real; the curve between them is illustrative. ---------- */
export let GW_LAST_OBS = "2026-11-22";
let GW_LAST_T = 0;
let FT_PER_PCT_POINT = 0.0138; // feet of deviation from typical per percentage point below 100
let GW_TYPICAL_NOW = 8.59;
const doy = (s: string) => Math.round((parse(s).getTime() - new Date(parse(s).getFullYear(), 0, 0).getTime()) / 86400000);
const phase = (date: string) => Math.sin((2 * Math.PI * (doy(date) - 160)) / 365);
export const typicalDepthOn = (date: string) => GW_TYPICAL_NOW + 1.2 * (phase(date) - phase(GW_LAST_OBS));
export let RANGE_SHALLOW = 0.9;
export let RANGE_DEEP = 0.5;

/** Point every illustrative series at the real snapshot for the selected watershed. Called whenever the river changes. */
export let REF_WATERSHED: Watershed = "Ipswich";
export function setReferenceWatershed(w: Watershed) {
  REF_WATERSHED = w;
  const river = measurementFor(w, "river");
  const gw = measurementFor(w, "ground");
  const rain = measurementFor(w, "rain");
  TYPICAL_RIVER_CFS = river.typical;
  GW_LAST_OBS = gw.measuredAt.slice(0, 10);
  GW_LAST_T = diffDays(REF, GW_LAST_OBS);
  GW_TYPICAL_NOW = gw.typical;
  FT_PER_PCT_POINT = (gw.current - gw.typical) / Math.max(1, 100 - gw.percentOfTypical);
  RANGE_SHALLOW = gw.typical - (gw.range?.shallow ?? gw.typical - 1);
  RANGE_DEEP = (gw.range?.deep ?? gw.typical + 1) - gw.typical;
  let sum = 0;
  for (let t = 0; t < 30; t++) sum += rainRaw(t);
  RAIN_SCALE = sum > 0 ? rain.current / sum : 1;
}
const devAt = (t: number, pct: number) => {
  const d0 = (100 - pct) * FT_PER_PCT_POINT;
  const w = 0.12 * Math.sin((t - GW_LAST_T) * 0.9);
  return t <= 100 ? d0 - (t - GW_LAST_T) * ((d0 + 0.4) / (100 - GW_LAST_T)) + w : -0.4 + 1.3 * Math.sin((t - 100) / 40) + w;
};
/** Observed depth on a date, or null when the well has no observation that day. */
export const observedDepthOn = (date: string, pct: number): number | null => {
  const t = diffDays(REF, date);
  return t < GW_LAST_T ? null : typicalDepthOn(date) + devAt(t, pct);
};
export type GwPoint = { from: string; to: string; label: string; axis: string; observed: number | null; typical: number; lo: number; hi: number; n: number };
export function gwPoints(p: Period, pct: number): GwPoint[] {
  const base = buildPoints("ground", pct, p);
  return groupsFor(p).map((g, i) => {
    const typ = g.reduce((s, d) => s + typicalDepthOn(d), 0) / g.length;
    const obs = g.map((d) => observedDepthOn(d, pct)).filter((v): v is number => v !== null);
    const f = (x: number) => Math.round(x * 10) / 10;
    return { from: g[0], to: g[g.length - 1], label: base[i].label, axis: base[i].axis, observed: obs.length ? f(obs.reduce((s, v) => s + v, 0) / obs.length) : null, typical: f(typ), lo: f(typ - RANGE_SHALLOW), hi: f(typ + RANGE_DEEP), n: g.length };
  });
}
export type GwCondition = "Deeper than typical" | "Within typical range" | "Shallower than typical";
export const gwCondition = (obs: number, p: { lo: number; hi: number }): GwCondition => (obs > p.hi ? "Deeper than typical" : obs < p.lo ? "Shallower than typical" : "Within typical range");
export function gwLatest(pct: number) {
  const typical = typicalDepthOn(GW_LAST_OBS);
  const observed = observedDepthOn(GW_LAST_OBS, pct)!;
  const hi = typical + RANGE_DEEP, lo = typical - RANGE_SHALLOW;
  return { date: GW_LAST_OBS, observed: Math.round(observed * 10) / 10, typical: Math.round(typical * 10) / 10, diff: Math.round((observed - typical) * 10) / 10, condition: gwCondition(observed, { lo, hi }) };
}
export function gwAnalysis(points: GwPoint[]): { trend: string; takeaway: string } | null {
  const obs = points.filter((x) => x.observed !== null);
  if (obs.length < 3) return null;
  const inRange = obs.filter((x) => x.observed! >= x.lo && x.observed! <= x.hi).length / obs.length;
  const q = Math.max(1, Math.floor(obs.length / 4));
  const m = (a: GwPoint[]) => a.reduce((s, x) => s + x.observed!, 0) / a.length;
  const diff = m(obs.slice(-q)) - m(obs.slice(0, q));
  const first = obs[0], last = obs[obs.length - 1];
  const endBeyond = last.observed! > last.hi;
  const closer = Math.abs(last.observed! - last.typical) < Math.abs(first.observed! - first.typical);
  if (inRange >= 0.7) return { trend: "Groundwater remained within the typical range", takeaway: "Groundwater remained close to the typical seasonal range during most of this period." };
  if (diff > 0.5 && endBeyond) return { trend: "Groundwater became deeper over this period", takeaway: "Groundwater became progressively deeper during this period and ended below the typical range." };
  if (diff < -0.5 && closer) return { trend: "Groundwater became shallower over this period", takeaway: "Groundwater became shallower during this period and moved closer to the typical seasonal range." };
  return { trend: diff > 0.5 ? "Groundwater became deeper over this period" : diff < -0.5 ? "Groundwater became shallower over this period" : "Groundwater varied without a clear overall trend", takeaway: "Groundwater varied during this period without a clear overall trend." };
}
