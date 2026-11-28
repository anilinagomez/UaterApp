import { Icon } from "./icons";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import "./charts.css";

/* ---------- Tokens (CSS variables, usable in SVG presentation attributes) ---------- */
export const ct = {
  primary: "var(--chart-series-primary)",
  primaryFill: "var(--chart-series-primary-fill)",
  secondary: "var(--chart-series-secondary)",
  rain: "var(--chart-series-rain)",
  groundwater: "var(--chart-series-groundwater)",
  reference: "var(--chart-reference)",
  referenceDark: "var(--chart-reference-dark)",
  eco: "var(--chart-eco)",
  range: "var(--chart-range)",
  selected: "var(--chart-selected)",
  comparison: "var(--chart-comparison)",
  grid: "var(--chart-grid-major)",
  gridMinor: "var(--chart-grid-minor)",
  axis: "var(--chart-axis-text)",
  surface: "var(--chart-surface)",
  linePrimary: 3,
  lineSecondary: 3,
  referenceLine: 1.5,
  guide: 1.5,
  pointSelectedR: 6,
};
/** Sample a series into points (gaps stay gaps) so a label can steer around it. */
export const linePts = (vals: (number | null)[], x: (i: number) => number, y: (v: number) => number): ([number, number] | null)[] => vals.map((v, i) => (v === null ? null : [x(i), y(v)] as [number, number]));

/** "Typical (100%)" reference label. Sits just above the dashed line near the right edge, on a light plate,
 *  and moves up, then left, until no data line, marker or selection guide passes through it. */
export function TypicalLabel({ text = "Typical (100%)", y, xMin, xMax, yMin, lines, cursorX }: { text?: string; y: number; xMin: number; xMax: number; yMin: number; lines: ([number, number] | null)[][]; cursorX?: number | null }) {
  const wd = Math.round(text.length * 6.5 + 14), ht = 20, inset = 10, gapAbove = 7;
  const hits = (x0: number, y0: number) => {
    const x1 = x0 + wd, y1 = y0 + ht, pad = 3;
    if (cursorX != null && cursorX >= x0 - 6 && cursorX <= x1 + 6) return true;
    for (const ln of lines) for (let i = 0; i < ln.length; i++) {
      const a = ln[i], b = ln[i + 1];
      if (!a) continue;
      const seg = b ? b : a;
      const n = Math.max(1, Math.ceil(Math.hypot(seg[0] - a[0], seg[1] - a[1]) / 3));
      for (let k = 0; k <= n; k++) {
        const px = a[0] + ((seg[0] - a[0]) * k) / n, py = a[1] + ((seg[1] - a[1]) * k) / n;
        if (px >= x0 - pad && px <= x1 + pad && py >= y0 - pad && py <= y1 + pad) return true;
      }
    }
    return false;
  };
  let pos: { x: number; y: number } | null = null;
  const span = xMax - xMin - wd - inset;
  search: for (let dx = 0; dx <= Math.max(0, span); dx += 14)
    for (let lvl = 0; lvl < 5; lvl++) {
      const x0 = xMax - inset - wd - dx, y0 = y - gapAbove - ht - lvl * 10;
      if (y0 < yMin) break;
      if (!hits(x0, y0)) { pos = { x: x0, y: y0 }; break search; }
    }
  if (!pos) pos = { x: xMax - inset - wd, y: Math.max(yMin, y - gapAbove - ht) };
  return (
    <g id="Typical label">
      <rect x={pos.x} y={pos.y} width={wd} height={ht} rx="5" fill="var(--chart-surface)" fillOpacity=".92" />
      <text x={pos.x + wd / 2} y={pos.y + 14} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--teal-soft)">{text}</text>
    </g>
  );
}

/** Y-axis reference marker for "Compared with typical": a compact "Typical" pill in the axis gutter at exactly 100%,
 *  with the dashed reference line starting from it. It replaces the plain 100% tick and any floating label, and never moves with the selected date. */
export const TYPICAL_GUTTER = 56;
/** Shared plot margins: just enough for the numbers, same on every chart. Labels sit 5 px from their axis. */
export const GUTTER_L = 34, GUTTER_R = 14, GUTTER_R_DUAL = 34;
export function TypicalMarker({ y, L }: { y: number; L: number }) {
  const wd = 52, ht = 28; // same height as the selected-date pill
  return (
    <g id="Typical marker">
      <path d={`M${wd} ${y}H${L}`} stroke={ct.reference} strokeWidth={ct.referenceLine} strokeDasharray="6 5" />
      <rect x={0.75} y={y - ht / 2} width={wd - 1.5} height={ht} rx={ht / 2} fill="var(--chart-surface)" stroke={ct.reference} strokeWidth="1.5" />
      <text x={wd / 2} y={y + 4.5} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--teal)">Typical</text>
    </g>
  );
}

/** Full measurement units and accessible condition text colours, shared by every Actual-values plot header. */
export const UNIT_FULL = { river: "Cubic feet per second", rain: "Inches", ground: "Feet below ground", demand: "Cubic feet per second" } as const;
export const COND_TEXT = { river: "var(--text-river)", rain: "var(--text-rain)", ground: "var(--text-ground)", demand: "var(--text-demand)" } as const;
export const condKeyOf = (label: string) => (/rain/i.test(label) ? "rain" : /ground/i.test(label) ? "ground" : /water use|municipal/i.test(label) ? "demand" : "river") as keyof typeof UNIT_FULL;
export const UNIT_SHORT = { river: "cfs", rain: "in", ground: "ft", demand: "cfs" } as const;
/** One-line header above a plotting area: "Name (unit)" in the condition colour. Several names share one unit. */
export function PlotHeader({ x, y, anchor = "start", names, unit }: { x: number; y: number; anchor?: "start" | "end"; names: { name: string; color: string }[]; unit: string }) {
  const unitFill = names.length === 1 ? names[0].color : "var(--teal-soft)";
  return (
    <text id="Plot header" x={x} y={y} textAnchor={anchor} fontSize="14">
      {names.map((n, k) => (<tspan key={n.name} fill={n.color} fontWeight="600" dx={k ? 8 : 0}>{n.name}</tspan>))}
      <tspan fill={unitFill} fontSize="12" fontWeight="400" dx="4">({unit})</tspan>
    </text>
  );
}

/** Halo behind direct labels so they stay legible over lines and bands. */
export const labelHalo = { stroke: "var(--chart-surface)", strokeWidth: 3, paintOrder: "stroke" } as const;

/* ---------- Plot helpers shared by every chart ---------- */
export function useChartWidth(min = 260) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(340);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(min, el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [min]);
  return { ref, w };
}

/** Touch, pointer and keyboard date selection. The same behavior in every chart. */
export function selectionHandlers(o: { ref: RefObject<HTMLElement | null>; L: number; plotW: number; N: number; idx: number | null; setIdx: (i: number | null) => void }) {
  const pick = (clientX: number) => {
    const el = o.ref.current!;
    const r = el.getBoundingClientRect();
    o.setIdx(Math.max(0, Math.min(o.N - 1, Math.round(((clientX - r.left - el.clientLeft - o.L) / o.plotW) * (o.N - 1)))));
  };
  return {
    tabIndex: 0,
    onPointerMove: (e: PointerEvent) => pick(e.clientX),
    onPointerDown: (e: PointerEvent) => pick(e.clientX),
    onPointerLeave: () => o.setIdx(null),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); o.setIdx(Math.max(0, (o.idx ?? o.N) - 1)); }
      if (e.key === "ArrowRight") { e.preventDefault(); o.setIdx(Math.min(o.N - 1, (o.idx ?? -1) + 1)); }
      if (e.key === "Escape") o.setIdx(null);
    },
  };
}

/** Line path that breaks wherever a value is missing. Never interpolates across a gap, never draws zero. */
export function gapPath(values: (number | null)[], x: (i: number) => number, y: (v: number) => number) {
  let d = "", pen = false;
  values.forEach((v, i) => {
    if (v === null) { pen = false; return; }
    d += `${pen ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
    pen = true;
  });
  return d;
}

/** Monotone cubic path through points (no overshoot). */
export function monotone(pts: [number, number][]) {
  const n = pts.length;
  if (n < 3) return pts.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join("");
  const dx: number[] = [], m: number[] = [], t: number[] = [];
  for (let i = 0; i < n - 1; i++) { dx.push(pts[i + 1][0] - pts[i][0]); m.push((pts[i + 1][1] - pts[i][1]) / dx[i]); }
  t.push(m[0]);
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
  t.push(m[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${(pts[i][0] + h).toFixed(1)} ${(pts[i][1] + t[i] * h).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)} ${(pts[i + 1][1] - t[i + 1] * h).toFixed(1)} ${pts[i + 1][0].toFixed(1)} ${pts[i + 1][1].toFixed(1)}`;
  }
  return d;
}
export const niceMax = (v: number) => { const p = 10 ** Math.floor(Math.log10(v)); const f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };

/* ---------- Components ---------- */
/** Chart / Header: the question, plus one short comparison statement. */
export function ChartHeader({ title, subtitle, as: Tag = "h3" }: { title?: string; subtitle?: string; as?: "h2" | "h3" }) {
  const [open, setOpen] = useState(false);
  if (!title && !subtitle) return null;
  // With a title, the scale and unit statement lives in a small info tip; without one it stays inline.
  return (
    <div className="ch-header">
      {title && (
        <div className="ch-title-row">
          <Tag className="ch-title">{title}</Tag>
          {subtitle && <button className="ch-info" aria-expanded={open} aria-label="About this chart: units and scale" onClick={() => setOpen((o) => !o)}><Icon name="info" size={16} /></button>}
        </div>
      )}
      {subtitle && (!title || open) && <p className="ch-sub" role={title ? "note" : undefined}>{subtitle}</p>}
    </div>
  );
}

/** Chart / Viewing period. Static text by default; a button when the period can be changed here. */
export function ViewingPeriod({ label, range, note, onOpen }: { label: string; range: string; note?: string; onOpen?: () => void }) {
  const body = (<><span className="ch-period-label">{label}</span><span className="ch-period-range">{range}{note ? ` · ${note}` : ""}</span></>);
  return onOpen ? (
    <button className="ch-period ch-period-btn" aria-haspopup="dialog" onClick={onOpen} aria-label={`Viewing period: ${label}, ${range}. Change period`}>{body}<Icon name="down" size={20} /></button>
  ) : (<p className="ch-period">{body}</p>);
}

/** Chart / Segmented control, for example Compared with typical | Actual values. */
export function SegmentedControl<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="ch-seg" role="group" aria-label={label}>
      {options.map((o) => (<button key={o.id} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>{o.label}</button>))}
    </div>
  );
}

/** Compared with typical | Actual values, full width. The scale statement lives in "How this comparison works". */
export function ModeControl({ value, onChange }: { value: "norm" | "actual"; onChange: (v: "norm" | "actual") => void }) {
  return (
    <div className="ch-modes">
      <SegmentedControl label="Scale" value={value} onChange={onChange} options={[{ id: "norm", label: "Compared with typical" }, { id: "actual", label: "Actual values" }]} />
    </div>
  );
}

/** Chart / Card: the single chart surface. Dimensions never change when a date is selected. */
export function ChartCard({ children, loading, innerRef }: { children: ReactNode; loading?: boolean; innerRef?: RefObject<HTMLDivElement | null> }) {
  return <div ref={innerRef} className={`ch-card ${loading ? "ch-loading" : ""}`}>{children}</div>;
}

export type SummaryItem = { label: string; value: string; unit?: string; tone?: "primary" | "secondary" | "rain" | "neutral" | "comparison" | "earth"; missing?: boolean };
/** One status system: orange = below typical (or deeper groundwater), green = typical, above typical, shallower. */
function statusPill(text: string): ReactNode {
  const below = /below typical|deeper than typical|less than typical/i.test(text);
  const ok = /above typical|at typical|near typical|within typical|shallower than typical|typical range/i.test(text);
  if (!below && !ok) return text;
  return <span className={`x-chip ${below ? "x-chip-warn" : "x-chip-ok"}`}>{text}</span>;
}
/** Chart / Selected date summary: the one place that shows exact values for the selected date. */
export function SelectedSummary({ date, items, note, reserveNote = 0 }: { date: string; items: SummaryItem[]; note?: ReactNode; reserveNote?: number }) {
  return (
    <section className="ch-summary" aria-label="Selected date values">
      <div className="ch-summary-row">
        <strong className="ch-summary-date">{date}</strong>
        <div className="ch-metrics">
          {items.map((m) => (
            <div key={m.label} className={`ch-metric ch-tone-${m.tone ?? "neutral"} ${m.missing ? "ch-missing" : ""}`}>
              <span>{m.label}</span>
              <span className="ch-value-line"><b>{m.value}</b><small>{m.unit && !m.missing ? m.unit : "\u00a0"}</small></span>
            </div>
          ))}
        </div>
      </div>
      {(note || reserveNote > 0) && <p className="ch-summary-note" style={reserveNote ? { minHeight: reserveNote } : undefined}>{note ? (typeof note === "string" ? statusPill(note) : note) : null}</p>}
    </section>
  );
}

/** Chart / Takeaway: one strong sentence, an optional smaller caveat. */
export function Takeaway({ children, caveat, title }: { children: ReactNode; caveat?: string; title?: string }) {
  return (
    <section className="ch-takeaway" aria-label={title ?? "Chart takeaway"}>
      <h3 className="ch-takeaway-title">{title ?? "Chart takeaway"}</h3>
      <p className="ch-takeaway-main">{children}</p>
      {caveat && <p className="ch-caveat">{caveat}</p>}
    </section>
  );
}

export type LegendItem = { kind: "line" | "dashed" | "bar" | "range" | "diamond" | "area"; color?: string; label: string };
/** Chart / Legend: only where direct labels are not enough. Shape plus color, never color alone. */
export function ChartLegend({ items, hideOnMobile }: { items: LegendItem[]; hideOnMobile?: boolean }) {
  return (
    <ul className={`ch-legend ${hideOnMobile ? "ch-hide-mobile" : ""}`} aria-label="Legend">
      {items.map((it) => (
        <li key={it.label}><span className={`ch-key ch-key-${it.kind}`} style={{ ["--k" as string]: it.color }} aria-hidden="true" /> {it.label}</li>
      ))}
    </ul>
  );
}

/** Chart / Interaction hint. Short on screen, complete for screen readers. */
export function InteractionHint() {
  return (<p className="ch-hint"><span aria-hidden="true">Drag across the chart to compare dates.</span><span className="ch-sr">Touch, hover, or use the left and right arrow keys to compare dates.</span></p>);
}

/** Chart / Data actions: View data table, then Download CSV. */
export function DataActions({ tableOpen, onToggleTable, onDownload, csvLabel = "Download CSV", csvBusy, helper, status, error, describe }: { tableOpen: boolean; onToggleTable: () => void; onDownload: () => void; csvLabel?: string; csvBusy?: boolean; helper?: string; status?: string; error?: string; describe?: string }) {
  return (
    <div className="ch-actions">
      <button className="x-btn" aria-expanded={tableOpen} aria-label={describe ? `${tableOpen ? "Hide data table" : "View data table"}, ${describe}` : undefined} onClick={onToggleTable}>{tableOpen ? "Hide data table" : "View data table"}</button>
      <button className="x-btn x-btn-primary" disabled={csvBusy} aria-label={describe ? `${csvLabel}, ${describe}` : undefined} onClick={onDownload}>{csvLabel}</button>
      {helper && <p className="ch-helper">{helper}</p>}
      {status && <p className="ch-helper" role="status">{status}</p>}
      {error && <p className="ch-error" role="alert">{error}</p>}
    </div>
  );
}

/** Chart / Sample data notice: one compact line. */
export function SampleNotice() {
  return (<p className="ch-sample" role="note">ⓘ Illustrative — not for judging real-world conditions or water safety.</p>);
}

/** Chart / Empty state (no data, or not enough data for the period). */
export function ChartEmpty({ title, children }: { title: string; children?: ReactNode }) {
  return (<div className="ch-empty" role="status"><p><strong>{title}</strong></p>{children}</div>);
}

/* ---------- Plot parts shared by every chart ---------- */
/** Chart / Axis: major horizontal gridlines (minor ones only on wider charts). */
export function ChartGrid({ ticks, y, x1, x2 }: { ticks: number[]; y: (v: number) => number; x1: number; x2: number }) {
  return <g id="Grid">{ticks.map((t) => <path key={t} d={`M${x1} ${y(t)}H${x2}`} stroke={ct.grid} />)}</g>;
}
export function YAxisLabels({ ticks, y, x, side = "left", fmt = (v: number) => String(v), color = ct.axis, id, edge }: { ticks: number[]; y: (v: number) => number; x: number; side?: "left" | "right"; fmt?: (v: number) => string; color?: string; id?: string; edge?: number }) {
  return (
    <g id={id ?? `Y axis / ${side}`}>
      {ticks.map((t) => <text key={t} x={side === "left" ? x - 5 : x + 5} y={y(t) + 4} textAnchor={side === "left" ? "end" : "start"} fontSize="12" fontWeight="600" fill={color}>{fmt(t)}</text>)}
    </g>
  );
}
/** About four date labels on mobile. The last one reads "Today" when the window ends on the latest day. */
export function XAxisLabels({ idxs, x, labels, y, last, hide, edge, center }: { idxs: number[]; x: (i: number) => number; labels: (i: number) => string; y: number; last: number; hide?: (px: number) => boolean; edge?: number; center?: boolean }) {
  return (
    <g id="X axis / Shared dates">
      {idxs.map((i) => (hide?.(x(i)) ? null : <text key={i} x={i === 0 && edge !== undefined ? edge : x(i)} y={y} textAnchor={center ? "middle" : i === 0 ? "start" : i === last ? "end" : "middle"} fontSize="12" fontWeight="600" fill={ct.axis}>{labels(i)}</text>))}
    </g>
  );
}
export const xTickIndexes = (n: number) => Array.from(new Set([0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1]));
/** Chart / Series label: direct label with a halo. */
export function SeriesLabel({ x, y, anchor = "end", color, children }: { x: number; y: number; anchor?: "start" | "end" | "middle"; color: string; children: ReactNode }) {
  return <text x={x} y={y} textAnchor={anchor} fontSize="12" fontWeight="800" fill={color} {...labelHalo}>{children}</text>;
}
/** Chart / Date cursor: vertical guide plus the yellow selected-date pill. The pill sits in the x-axis label row, centered on the exact x
 *  (it replaces the plain label while selected). Only the pill is kept inside `bounds`; the guide and data point never move. */
export function DateCursor({ x, top, bottom, chip, bounds }: { x: number; top: number; bottom: number; chip?: { label: string }; w?: number; bounds?: [number, number] }) {
  const half = 34; // small pill: 28px high, hugs a short date
  const cx = bounds ? Math.max(bounds[0] + half, Math.min(bounds[1] - half, x)) : x;
  const base = bottom + 18; // same baseline as the axis labels
  return (
    <g id="Date cursor">
      <path d={`M${x} ${top}V${bottom}`} stroke={ct.selected} strokeWidth={ct.guide} />
      {chip && (<><rect x={cx - half} y={base - 19} width="68" height="28" rx="14" fill="var(--sand, #FBE8A6)" stroke={ct.selected} strokeWidth="2" /><text x={cx} y={base} textAnchor="middle" fontSize="14" fontWeight="700" fill={ct.selected}>{chip.label}</text></>)}
    </g>
  );
}
/** Chart / Selected marker: circle or diamond so series differ by shape as well as color. */
export function SelectedMarker({ shape = "circle", cx, cy, color }: { shape?: "circle" | "diamond"; cx: number; cy: number; color: string }) {
  return shape === "circle"
    ? <circle cx={cx} cy={cy} r={ct.pointSelectedR} fill={ct.surface} stroke={color} strokeWidth="3" />
    : <rect x={cx - 6} y={cy - 6} width="12" height="12" rx="2" transform={`rotate(45 ${cx} ${cy})`} fill={ct.surface} stroke={color} strokeWidth="3" />;
}

/* ---------- Chart / Shell ---------- */
export type ChartState = "default" | "empty" | "nodata" | "loading" | "error";
export type ChartContext = "single" | "multi" | "dual" | "compared";
export type ChartSize = "mobile" | "tablet" | "desktop";

export function useChartSize(): ChartSize {
  const get = (): ChartSize => (typeof window === "undefined" ? "mobile" : window.matchMedia("(min-width: 1024px)").matches ? "desktop" : window.matchMedia("(min-width: 600px)").matches ? "tablet" : "mobile");
  const [s, setS] = useState<ChartSize>(get);
  useEffect(() => {
    const on = () => setS(get());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return s;
}

/** One layout for every analytical chart:
 *  header, period, controls, plot, selected-date summary, takeaway, hint, legend, options, actions, footer.
 *  Non-default states replace the plot area and keep the same card footprint. */
export function ChartShell(p: {
  title?: string; subtitle?: string; titleAs?: "h2" | "h3"; period?: ReactNode; controls?: ReactNode;
  plot?: ReactNode; summary?: ReactNode; takeaway?: ReactNode; hint?: ReactNode; legend?: ReactNode; options?: ReactNode; actions?: ReactNode; footer?: ReactNode;
  state?: ChartState; context?: ChartContext; emptyTitle?: string; emptyBody?: ReactNode; onRetry?: () => void; scaleNote?: string;
}) {
  const size = useChartSize();
  const state = p.state ?? "default";
  return (
    <section className="ch-shell" data-size={size} data-state={state} data-context={p.context ?? "single"}>
      <ChartHeader title={p.title} subtitle={p.subtitle} as={p.titleAs} />
      {p.period}
      {p.controls}
      {state === "default" && (
        <>
          <div className="ch-main">{p.summary}{p.plot}</div>
          {p.takeaway}{p.hint}{p.legend}{p.options}{p.actions}
        </>
      )}
      {state === "loading" && <div className="ch-skeleton" role="status" aria-busy="true"><span className="ch-sr">Loading chart</span></div>}
      {(state === "empty" || state === "nodata") && <ChartEmpty title={p.emptyTitle ?? (state === "nodata" ? "No data available" : "Not enough data")}>{p.emptyBody}</ChartEmpty>}
      {state === "error" && (
        <div className="ch-errorcard" role="alert"><strong>We couldn’t load this information</strong><p>Check your connection and try again.</p>{p.onRetry && <button className="x-btn" onClick={p.onRetry}>Try again</button>}</div>
      )}
      {p.scaleNote && (
        <details className="x-disclosure">
          <summary><span>How this comparison works</span><Icon name="down" size={20} /></summary>
          <div className="x-disclosure-body"><p>{p.scaleNote}</p></div>
        </details>
      )}
      {p.footer}
    </section>
  );
}
